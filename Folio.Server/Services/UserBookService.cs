using System.Net;
using Microsoft.EntityFrameworkCore;

namespace Folio.Server.Services;

public sealed class UserBookService(AppDbContext context, IBookService bookService) : IUserBookService
{
    private readonly AppDbContext _context = context;
    private readonly IBookService _bookService = bookService;

    private static UserBookResponse Map(UserBook item) =>
        new(item.Id,
            BookService.Map(item.Book),
            item.Status, item.CurrentPage, item.Rating, item.Review, item.Notes, item.StartedAt, item.FinishedAt);

    public async Task<UserBookResponse?> GetAsync(Guid userId, Guid id)
    {
        var item = await _context.UserBooks
            .AsNoTracking()
            .Include(ub => ub.Book)
            .FirstOrDefaultAsync(ub => ub.Id == id && ub.UserId == userId);
        return item is null ? null : Map(item);
    }

    public async Task<IReadOnlyList<UserBookResponse>> GetAllAsync(Guid userId)
    {
        var items = await _context.UserBooks
            .AsNoTracking()
            .Include(ub => ub.Book)
            .Where(ub => ub.UserId == userId)
            .ToListAsync();
        return items.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<UserBookResponse>> GetFilteredAsync(Guid userId, IReadOnlyDictionary<string, string> filter)
    {
        var items = await _context.UserBooks
            .AsNoTracking()
            .Include(ub => ub.Book)
            .Where(ub => ub.UserId == userId)
            .ApplyFilter(filter)
            .ToListAsync();
        return items.Select(Map).ToList();
    }

    // Idempotent on (user, book): a second create for the same book updates the existing entry.
    public async Task<UserBookResponse> CreateAsync(Guid userId, CreateUserBookRequest request)
    {
        var book = await _context.Books.FindAsync(request.BookId)
            ?? throw new APIException(HttpStatusCode.BadRequest, $"Book '{request.BookId}' does not exist.");

        var item = await _context.UserBooks
            .FirstOrDefaultAsync(ub => ub.UserId == userId && ub.BookId == request.BookId);

        if (item is null)
        {
            item = new UserBook { UserId = userId, BookId = request.BookId };
            _context.UserBooks.Add(item);
        }

        item.Status = request.Status;
        item.CurrentPage = request.CurrentPage;
        item.Rating = request.Rating;
        item.Review = request.Review;
        item.Notes = request.Notes ?? item.Notes;
        item.StartedAt = request.StartedAt;
        item.FinishedAt = request.FinishedAt;
        item.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        item.Book = book;
        return Map(item);
    }

    public async Task<UserBookResponse?> UpdateAsync(Guid userId, Guid id, UpdateUserBookRequest request)
    {
        var item = await _context.UserBooks
            .Include(ub => ub.Book)
            .FirstOrDefaultAsync(ub => ub.Id == id && ub.UserId == userId);
        if (item is null) return null;

        item.Status = request.Status ?? item.Status;
        item.CurrentPage = request.CurrentPage ?? item.CurrentPage;
        item.Rating = request.Rating ?? item.Rating;
        item.Review = request.Review ?? item.Review;
        item.Notes = request.Notes ?? item.Notes;
        item.StartedAt = request.StartedAt ?? item.StartedAt;
        item.FinishedAt = request.FinishedAt ?? item.FinishedAt;
        item.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Map(item);
    }

    public async Task<bool> DeleteAsync(Guid userId, Guid id)
    {
        var item = await _context.UserBooks
            .FirstOrDefaultAsync(ub => ub.Id == id && ub.UserId == userId);
        if (item is null) return false;

        _context.UserBooks.Remove(item);
        await _context.SaveChangesAsync();
        return true;
    }

    // Resolves a book from Google (volume id / ISBN / title+author) and shelves it for the user.
    public async Task<UserBookResponse?> ImportAsync(Guid userId, ImportUserBookRequest request)
    {
        var book = await _bookService.ImportAsync(request.GoogleVolumeId, request.Isbn, request.Title, request.Author);
        if (book is null) return null;

        return await CreateAsync(userId, new CreateUserBookRequest(
            book.Id,
            request.Status,
            request.CurrentPage,
            request.Rating,
            request.Review,
            request.Notes,
            request.StartedAt,
            request.FinishedAt));
    }
}
