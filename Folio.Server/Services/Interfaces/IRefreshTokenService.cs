namespace Folio.Server.Services.Interfaces;

public interface IRefreshTokenService
{
    Task<IReadOnlyList<RefreshTokenResponse>> GetAllAsync();
    Task<bool> RevokeAsync(int id);
}
