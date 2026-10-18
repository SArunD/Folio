using Folio.Server.Models;

namespace Folio.Server.Services;

public interface ITokenService
{
    string CreateToken(User user);
}
