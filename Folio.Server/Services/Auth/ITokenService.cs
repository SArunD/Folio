namespace Folio.Server.Services.Auth;

public interface ITokenService
{
    Task<AuthResponse> CreateTokenAsync(User user);
    Task<RefreshResponse> RefreshTokenAsync(string refreshToken);
}
