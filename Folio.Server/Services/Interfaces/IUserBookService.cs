namespace Folio.Server.Services.Interfaces;

public interface IUserBookService
{
    Task<UserBookResponse?> GetAsync(Guid userId, Guid id);
    Task<IReadOnlyList<UserBookResponse>> GetAllAsync(Guid userId);
    Task<IReadOnlyList<UserBookResponse>> GetFilteredAsync(Guid userId, IReadOnlyDictionary<string, string> filter);
    Task<UserBookResponse> CreateAsync(Guid userId, CreateUserBookRequest request);
    Task<UserBookResponse?> ImportAsync(Guid userId, ImportUserBookRequest request);
    Task<UserBookResponse?> UpdateAsync(Guid userId, Guid id, UpdateUserBookRequest request);
    Task<bool> DeleteAsync(Guid userId, Guid id);
}
