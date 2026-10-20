using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Folio.Server.Services.Auth;

public sealed class TokenService(IOptions<JwtOptions> options, AppDbContext dbContext) : ITokenService
{
    private readonly JwtOptions _jwt = options.Value;
    private readonly AppDbContext _context = dbContext;

    private string CreateAccessToken(IEnumerable<Claim> claims, DateTime expiresOn)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.SecretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            expires: expiresOn,
            signingCredentials: credentials);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private string CreateRefreshToken()
    {
        var randomNumber = new byte[32];
        RandomNumberGenerator.Create().GetBytes(randomNumber);
        return Convert.ToBase64String(randomNumber);
    }

    private async Task SaveRefreshTokenAsync(Guid userId, string token, DateTime expiresOn)
    {
        _context.RefreshTokens.Add(
            new RefreshToken 
            {
                UserId = userId,
                Token = token,
                CreatedAt = DateTime.UtcNow,
                ExpiresOn = expiresOn
            }
        );
        await _context.SaveChangesAsync();
    }

    private ClaimsPrincipal? GetPrincipalFromExpiredToken(string token)
    {
        var tokenValidationParameters = new TokenValidationParameters
        {
            ValidateAudience = true,
            ValidAudience = _jwt.Audience,
            ValidateIssuer = true,
            ValidIssuer = _jwt.Issuer,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.SecretKey)),
            ValidateLifetime = false
        };

        try
        {
            var principal = new JwtSecurityTokenHandler().ValidateToken(token, tokenValidationParameters, out var securityToken);
            if (securityToken is not JwtSecurityToken jwtSecurityToken || 
                !jwtSecurityToken.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
            {
                return null;
            }

            return principal;
        }
        catch
        {
            return null;
        }
    }

    public async Task<AuthResponse> CreateTokenAsync(User user)
    {
        var expiresOn = DateTime.UtcNow.AddMinutes(_jwt.ExpiryMinutes);
        Claim[] claims = 
        [
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.UniqueName, user.Username)
        ];
        var accessToken = CreateAccessToken(claims, expiresOn);
        var refreshToken = CreateRefreshToken();

        await SaveRefreshTokenAsync(user.Id, refreshToken, DateTime.UtcNow.AddDays(3));
        return new AuthResponse(accessToken, refreshToken, expiresOn);
    }

    public async Task<AuthResponse> RefreshTokenAsync(string accessToken, string refreshToken)
    {
        var principal = GetPrincipalFromExpiredToken(accessToken);
        var userIdString = principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        if (userIdString == null || !Guid.TryParse(userIdString, out Guid userId))
        {
            throw new SecurityTokenException("Invalid token configuration.");
        }

        var existingToken = _context.RefreshTokens
        .FirstOrDefault(t => t.Token == refreshToken && t.UserId == userId && !t.IsRevoked && t.ExpiresOn > DateTime.UtcNow);
        if (existingToken is null)
        {
            throw new SecurityTokenException("Refresh token is invalid, expired, or revoked.");
        }

        var expiresOn = DateTime.UtcNow.AddMinutes(_jwt.ExpiryMinutes);
        var newAccessToken = CreateAccessToken(principal!.Claims, expiresOn);
        return new AuthResponse(newAccessToken, existingToken.Token, expiresOn);
    }
}
