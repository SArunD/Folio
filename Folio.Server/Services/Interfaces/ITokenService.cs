namespace Folio.Server.Services.Interfaces;

public interface ITokenService
{
    Task<AuthResponse> CreateTokenAsync(User user);
    Task<RefreshResponse> RefreshTokenAsync(string refreshToken);
    Task RevokeTokenAsync(Guid userId);
}
