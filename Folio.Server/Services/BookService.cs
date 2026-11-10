using Microsoft.EntityFrameworkCore;

namespace Folio.Server.Services;

public sealed class BookService(AppDbContext dbContext, HttpClient http) : IBookService
{
    private readonly AppDbContext _context = dbContext;
    private readonly HttpClient _http = http;

    private static BookResponse Map(Book book) =>
        new(book.Id, book.Title, book.Author, book.PageCount, book.Thumbnail);

    private async Task<Book?> FindExistingAsync(string? volumeId)
    {
        if (string.IsNullOrWhiteSpace(volumeId)) return null;
        return await _context.Books
            .FirstOrDefaultAsync(b => b.GoogleVolumeId == volumeId);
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

    public async Task<BookResponse> ImportFromGoogleAsync(string volumeId)
    {
        var volume = await _http.GetFromJsonAsync<GoogleVolume>($"volumes/{volumeId}")
            ?? throw new InvalidOperationException($"Google Books volume '{volumeId}' was not found.");
        var info = volume.VolumeInfo;
        
        return await CreateAsync(new CreateBookRequest(
            info?.Title ?? "Unknown",
            info?.Authors is null or { Length: 0 } ? null : string.Join(", ", info.Authors),
            info?.PageCount ?? 0,
            info?.ImageLinks?.Thumbnail,
            volume.Id));
    }
}
