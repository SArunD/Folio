using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/admin/refresh-tokens")]
[Authorize(Roles = "Admin")]
public sealed class RefreshTokensController(IRefreshTokenService refreshTokenService) : ControllerBase
{
    private readonly IRefreshTokenService _refreshTokenService = refreshTokenService;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<RefreshTokenResponse>>> GetAll()
        => Ok(await _refreshTokenService.GetAllAsync());

    [HttpPost("{id:int}/revoke")]
    public async Task<ActionResult> Revoke(int id)
    {
        var revoked = await _refreshTokenService.RevokeAsync(id);
        return revoked ? NoContent() : NotFound();
    }
}
