using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace Folio.Server.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static Guid GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                    ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? throw new InvalidOperationException("Authenticated principal is missing a user_id claim.");

        return Guid.Parse(value);
    }
}
