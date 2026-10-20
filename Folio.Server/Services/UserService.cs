using Microsoft.EntityFrameworkCore;

namespace Folio.Server.Services;

public sealed class UserService(AppDbContext context) : IUserService
{
    private readonly AppDbContext _context = context;

    public async Task<User?> AuthenticateAsync(string username, string password)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (user is null) return null;
        if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash)) return null;
        return user;
    }
}
