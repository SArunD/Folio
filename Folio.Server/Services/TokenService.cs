using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Folio.Server.Services;

public sealed class TokenService(IOptions<JwtOptions> options, AppDbContext dbContext) : ITokenService
{
    private readonly JwtOptions _jwt = options.Value;
    private readonly AppDbContext _context = dbContext;

    private static Claim[] CreateClaims(User user) =>
    [
        new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
        new Claim(JwtRegisteredClaimNames.UniqueName, user.Username),
        new Claim(ClaimTypes.Role, user.Role.ToString())
    ];

    private static string CreateRefreshToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));

    private static string HashRefreshToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private string CreateAccessToken(IEnumerable<Claim> claims, DateTime expiresOn)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.SecretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var newClaims = claims.Append(new Claim(
            JwtRegisteredClaimNames.Iat,
            DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(),
            ClaimValueTypes.Integer64));
        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: newClaims,
            expires: expiresOn,
            signingCredentials: credentials);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private async Task SaveRefreshTokenAsync(Guid userId, string token, DateTime expiresOn)
    {
        var tokenHash = HashRefreshToken(token);
        var existingToken = await _context.RefreshTokens.FirstOrDefaultAsync(t => t.UserId == userId);
        if (existingToken is null)
        {
            _context.RefreshTokens.Add(
                new RefreshToken
                {
                    UserId = userId,
                    TokenHash = tokenHash,
                    CreatedAt = DateTime.UtcNow,
                    ExpiresOn = expiresOn
                }
            );
        }
        else
        {
            existingToken.TokenHash = tokenHash;
            existingToken.IsRevoked = false;
            existingToken.CreatedAt = DateTime.UtcNow;
            existingToken.ExpiresOn = expiresOn;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<AuthResponse> CreateTokenAsync(User user)
    {
        var expiresOn = DateTime.UtcNow.AddMinutes(_jwt.ExpiryMinutes);
        var accessToken = CreateAccessToken(CreateClaims(user), expiresOn);
        var refreshToken = CreateRefreshToken();

        await SaveRefreshTokenAsync(user.Id, refreshToken, DateTime.UtcNow.AddDays(AuthCookies.RefreshTokenLifetimeDays));
        return new AuthResponse(accessToken, refreshToken, expiresOn);
    }

    public async Task<RefreshResponse> RefreshTokenAsync(string refreshToken)
    {
        var hashedToken = HashRefreshToken(refreshToken);
        var existingToken = await _context.RefreshTokens
            .FirstOrDefaultAsync(t => t.TokenHash == hashedToken);
        if (existingToken is null || existingToken.IsRevoked || existingToken.ExpiresOn <= DateTime.UtcNow)
        {
            throw new SecurityTokenException("Refresh token is invalid, expired, or revoked.");
        }

        var user = await _context.Users.FindAsync(existingToken.UserId);
        if (user is null)
        {
            throw new SecurityTokenException("User not found.");
        }

        var newRefreshToken = CreateRefreshToken();
        var refreshExpiresOn = DateTime.UtcNow.AddDays(AuthCookies.RefreshTokenLifetimeDays);

        // Atomic rotation: only succeeds while the token is still current and unrevoked, so two
        // concurrent refreshes cannot both rotate it (the loser gets 0 rows and is rejected).
        var rotated = await _context.RefreshTokens
            .Where(t => t.Id == existingToken.Id && t.TokenHash == hashedToken && !t.IsRevoked)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(t => t.TokenHash, HashRefreshToken(newRefreshToken))
                .SetProperty(t => t.IsRevoked, false)
                .SetProperty(t => t.CreatedAt, DateTime.UtcNow)
                .SetProperty(t => t.ExpiresOn, refreshExpiresOn));
        if (rotated == 0)
        {
            throw new SecurityTokenException("Refresh token has already been used.");
        }

        var expiresOn = DateTime.UtcNow.AddMinutes(_jwt.ExpiryMinutes);
        var newAccessToken = CreateAccessToken(CreateClaims(user), expiresOn);
        return new RefreshResponse(newAccessToken, newRefreshToken, expiresOn);
    }

    public async Task RevokeTokenAsync(Guid userId)
    {
        await _context.RefreshTokens
            .Where(t => t.UserId == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.IsRevoked, true));
    }
}
