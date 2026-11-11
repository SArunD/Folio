namespace Folio.Server.Services.Interfaces;

public interface IUserService
{
    Task<UserResponse?> GetAsync(Guid id);
    Task<IReadOnlyList<UserResponse>> GetAllAsync();
    Task<UserResponse?> CreateAsync(CreateUserRequest request);
    Task<UserResponse?> UpdateAsync(Guid id, UpdateUserRequest request);
    Task<bool> DeleteAsync(Guid id);
    Task<UserResponse?> SetRoleAsync(Guid id, Role role);
    Task<User?> AuthenticateAsync(string username, string password);
}
