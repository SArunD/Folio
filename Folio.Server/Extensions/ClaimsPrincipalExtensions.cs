using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;

namespace Folio.Server.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static Guid GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                    ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (value is null || !Guid.TryParse(value, out var id))
            throw new APIException(HttpStatusCode.Unauthorized, "Authenticated principal is missing a valid user id claim.");

        return id;
    }
}
