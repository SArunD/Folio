namespace Folio.Server.Services.Auth;

public interface ITokenService
{
    Task<AuthResponse> CreateTokenAsync(User user);
    Task<AuthResponse> RefreshTokenAsync(string AccessToken, string refreshToken);
}
