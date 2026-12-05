using Microsoft.EntityFrameworkCore;
using System.Net;

namespace Folio.Server.Services;

public sealed class BookService(AppDbContext dbContext, HttpClient http, IConfiguration configuration) : IBookService
{
    private readonly AppDbContext _context = dbContext;
    private readonly HttpClient _http = http;
    private readonly string? _apiKey = configuration["GCP:BooksAPIKey"];

    internal static BookResponse Map(Book book) =>
        new(book.Id, book.Title, book.Author, book.PageCount, book.Topics, book.PublishedYear, book.Description, book.Thumbnail);

    // Google's publishedDate is "YYYY", "YYYY-MM", or "YYYY-MM-DD".
    private static int? ParseYear(string? publishedDate) =>
        publishedDate is { Length: >= 4 } && int.TryParse(publishedDate[..4], out var year) ? year : null;

    private static string[] ParseTopics(string[]? categories) =>
        categories?
            .SelectMany(category => category.Split(
                [',', '/'],
                StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray() ?? [];

    private async Task<Book?> FindExistingAsync(string? volumeId)
    {
        if (string.IsNullOrWhiteSpace(volumeId)) return null;
        return await _context.Books
            .FirstOrDefaultAsync(b => b.GoogleVolumeId == volumeId);
    }

    // Exact volume id first, then an ISBN / title / author search.
    private async Task<GoogleVolume?> FindVolumeAsync(string? volumeId, string? isbn, string? title, string? author)
    {
        if (!string.IsNullOrWhiteSpace(volumeId))
            return await GetFromGoogleAsync<GoogleVolume>($"volumes/{Uri.EscapeDataString(volumeId.Trim())}");

        var terms = new List<string>();
        if (!string.IsNullOrWhiteSpace(isbn)) terms.Add($"isbn:{Uri.EscapeDataString(isbn.Trim())}");
        if (!string.IsNullOrWhiteSpace(title)) terms.Add($"intitle:{Uri.EscapeDataString(title.Trim())}");
        if (!string.IsNullOrWhiteSpace(author)) terms.Add($"inauthor:{Uri.EscapeDataString(author.Trim())}");
        if (terms.Count == 0) return null;

        var search = await GetFromGoogleAsync<GoogleVolumesResponse>($"volumes?q={string.Join('+', terms)}");
        return search?.Items?.FirstOrDefault();
    }

    // 404 means "nothing matched"; any other failure (e.g. 429) is surfaced.
    private async Task<T?> GetFromGoogleAsync<T>(string path)
    {
        var url = string.IsNullOrWhiteSpace(_apiKey)
            ? path
            : $"{path}{(path.Contains('?') ? '&' : '?')}key={_apiKey}";

        using var response = await _http.GetAsync(url);
        if (!response.IsSuccessStatusCode)
        {
            if (response.StatusCode == HttpStatusCode.NotFound) return default;
            throw new HttpRequestException($"Google Books returned {(int)response.StatusCode} {response.ReasonPhrase}.");
        }

        return await response.Content.ReadFromJsonAsync<T>();
    }

    public async Task<BookResponse?> GetAsync(Guid id)
    {
        var book = await _context.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == id);
        return book is null ? null : Map(book);
    }

    public async Task<IReadOnlyList<BookResponse>> GetAllAsync()
    {
        var books = await _context.Books
            .AsNoTracking()
            .OrderBy(b => b.Title)
            .ToListAsync();

        return books.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<BookResponse>> GetFilteredAsync(IReadOnlyDictionary<string, string> filter)
    {
        var results = await _context.Books
            .AsNoTracking()
            .ApplyFilter(filter)
            .OrderBy(b => b.Title)
            .ToListAsync();

        return results.Select(Map).ToList();
    }

    public async Task<BookResponse> CreateAsync(CreateBookRequest request)
    {
        var book = await FindExistingAsync(request.GoogleVolumeId);
        if (book is null)
        {
            _context.Books.Add(book = new Book());
        }

        book.Title = request.Title;
        book.Author = request.Author;
        book.PageCount = request.PageCount;
        book.Topics = request.Topics ?? [];
        book.PublishedYear = request.PublishedYear ?? book.PublishedYear;
        book.Description = request.Description ?? book.Description;
        book.Thumbnail = request.Thumbnail;
        book.GoogleVolumeId = request.GoogleVolumeId;

        await _context.SaveChangesAsync();
        return Map(book);
    }

    public async Task<BookResponse?> UpdateAsync(Guid id, UpdateBookRequest request)
    {
        var book = await _context.Books.FirstOrDefaultAsync(b => b.Id == id);
        if (book is null) return null;

        book.Title = request.Title ?? book.Title;
        book.Author = request.Author ?? book.Author;
        book.PageCount = request.PageCount ?? book.PageCount;
        book.Topics = request.Topics ?? book.Topics;
        book.PublishedYear = request.PublishedYear ?? book.PublishedYear;
        book.Description = request.Description ?? book.Description;
        book.Thumbnail = request.Thumbnail ?? book.Thumbnail;
        book.GoogleVolumeId = request.GoogleVolumeId ?? book.GoogleVolumeId;

        await _context.SaveChangesAsync();
        return Map(book);
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var book = await _context.Books.FirstOrDefaultAsync(b => b.Id == id);
        if (book is null) return false;

        _context.Books.Remove(book);
        await _context.SaveChangesAsync();
        return true;
    }

    public Task<bool> IsImportedAsync(string googleVolumeId) =>
        _context.Books.AnyAsync(book => book.GoogleVolumeId == googleVolumeId);

    public async Task<BookResponse?> ImportAsync(string? volumeId, string? isbn, string? title, string? author)
    {
        var volume = await FindVolumeAsync(volumeId, isbn, title, author);
        if (volume is null) return null;

        var info = volume.VolumeInfo;
        return await CreateAsync(new CreateBookRequest(
            info?.Title ?? "Unknown",
            info?.Authors is { Length: > 0 } authors ? string.Join(", ", authors) : null,
            info?.PageCount ?? 0,
            ParseTopics(info?.Categories),
            ParseYear(info?.PublishedDate),
            info?.Description,
            info?.ImageLinks?.Thumbnail,
            volume.Id));
    }

    public async Task<IReadOnlyList<GoogleBookResult>> SearchAsync(string query)
    {
        if (string.IsNullOrWhiteSpace(query)) return [];

        var search = await GetFromGoogleAsync<GoogleVolumesResponse>($"volumes?q={Uri.EscapeDataString(query.Trim())}");
        var volumes = search?.Items?
            .DistinctBy(volume => volume.Id)
            .ToArray() ?? [];
        if (volumes.Length == 0) return [];

        var volumeIds = volumes.Select(volume => volume.Id).ToArray();
        var importedIds = await _context.Books
            .AsNoTracking()
            .Where(book => book.GoogleVolumeId != null && volumeIds.Contains(book.GoogleVolumeId))
            .Select(book => book.GoogleVolumeId!)
            .ToHashSetAsync();

        return volumes
            .Select(v => new GoogleBookResult(
                v.Id,
                v.VolumeInfo?.Title,
                v.VolumeInfo?.Authors ?? [],
                v.VolumeInfo?.Categories ?? [],
                v.VolumeInfo?.ImageLinks?.Thumbnail,
                v.VolumeInfo?.PublishedDate,
                importedIds.Contains(v.Id)))
            .ToArray();
    }
}
