namespace Folio.Server.Services;

public interface IBookService
{
    Task<BookResponse> CreateAsync(CreateBookRequest request);
    // Task<IReadOnlyList<BookResponse>> SearchAsync(string query);
    // Task<BookResponse?> GetAsync(Guid id);
    // Task<BookResponse> ImportFromGoogleAsync(string volumeId);
}
