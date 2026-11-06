namespace Folio.Server.Services;

public interface IBookService
{
    Task<BookResponse?> GetAsync(Guid id);
    Task<IReadOnlyList<BookResponse>> GetAllAsync();
    Task<IReadOnlyList<BookResponse>> GetFilteredAsync(BookFilterRequest filter);
    Task<BookResponse> CreateAsync(CreateBookRequest request);
    Task<BookResponse?> UpdateAsync(Guid id, UpdateBookRequest request);
    Task<bool> DeleteAsync(Guid id);
    Task<BookResponse> ImportFromGoogleAsync(string volumeId);
}
