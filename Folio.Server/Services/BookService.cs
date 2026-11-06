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

    private async Task<BookResponse> ImportFromGoogleAsync(string volumeId)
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
}
