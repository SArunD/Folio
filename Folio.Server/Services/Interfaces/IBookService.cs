namespace Folio.Server.Services.Interfaces;

public interface IBookService
{
    Task<BookResponse?> GetAsync(Guid id);
    Task<IReadOnlyList<BookResponse>> GetAllAsync();
    Task<IReadOnlyList<BookResponse>> GetFilteredAsync(IReadOnlyDictionary<string, string> filter);
    Task<BookResponse> CreateAsync(CreateBookRequest request);
    Task<BookResponse?> UpdateAsync(Guid id, UpdateBookRequest request);
    Task<bool> DeleteAsync(Guid id);
    Task<bool> IsImportedAsync(string googleVolumeId);
    Task<BookResponse?> ImportAsync(string? volumeId, string? isbn, string? title, string? author);
    Task<IReadOnlyList<GoogleBookResult>> SearchAsync(string query);
}
