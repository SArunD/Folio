using Microsoft.EntityFrameworkCore;

namespace Folio.Server.Services;

public sealed class RefreshTokenService(AppDbContext context) : IRefreshTokenService
{
    private readonly AppDbContext _context = context;

    public async Task<IReadOnlyList<RefreshTokenResponse>> GetAllAsync()
    {
        var items = await _context.RefreshTokens
            .AsNoTracking()
            .Join(
                _context.Users.AsNoTracking(),
                token => token.UserId,
                user => user.Id,
                (token, user) => new { token, user })
            .OrderBy(entry => entry.user.Username)
            .ToListAsync();

        return items
            .Select(entry => new RefreshTokenResponse(
                entry.token.Id,
                entry.token.UserId,
                entry.user.Username,
                entry.user.Email,
                entry.token.IsRevoked,
                entry.token.CreatedAt,
                entry.token.ExpiresOn))
            .ToList();
    }

    public async Task<bool> RevokeAsync(int id)
    {
        var token = await _context.RefreshTokens.FirstOrDefaultAsync(t => t.Id == id);
        if (token is null) return false;

        token.IsRevoked = true;
        await _context.SaveChangesAsync();
        return true;
    }
}
