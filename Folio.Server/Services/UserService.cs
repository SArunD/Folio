using Microsoft.EntityFrameworkCore;

namespace Folio.Server.Services;

public sealed class UserService(AppDbContext context) : IUserService
{
    private readonly AppDbContext _context = context;
    
    private static UserResponse Map(User user) =>
        new(user.Id, user.Username, user.Email, user.Role, user.CreatedAt, user.UpdatedAt);

    public async Task<UserResponse?> GetAsync(Guid id)
    {
        var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        return user is null ? null : Map(user);
    }

    public async Task<IReadOnlyList<UserResponse>> GetAllAsync()
        => await _context.Users
            .AsNoTracking()
            .OrderBy(u => u.Username)
            .Select(user => new UserResponse(
                user.Id,
                user.Username,
                user.Email,
                user.Role,
                user.CreatedAt,
                user.UpdatedAt))
            .ToListAsync();

    public async Task<UserResponse?> CreateAsync(CreateUserRequest request)
    {
        var taken = await _context.Users
            .AnyAsync(u => u.Username == request.Username || u.Email == request.Email);
        if (taken) return null;

        var user = new User
        {
            Username = request.Username,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        return Map(user);
    }

    public async Task<UserResponse?> UpdateAsync(Guid id, UpdateUserRequest request)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return null;

        user.Username = request.Username ?? user.Username;
        user.Email = request.Email ?? user.Email;
        if (request.Password is not null) user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Map(user);
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return false;

        await _context.UserBooks
            .Where(ub => ub.UserId == id)
            .ExecuteDeleteAsync();
        await _context.RefreshTokens
            .Where(t => t.UserId == id)
            .ExecuteDeleteAsync();

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<UserResponse?> SetRoleAsync(Guid id, Role role)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return null;

        user.Role = role;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Map(user);
    }

    public async Task<User?> AuthenticateAsync(string username, string password)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (user is null) return null;
        if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash)) return null;
        return user;
    }
}
