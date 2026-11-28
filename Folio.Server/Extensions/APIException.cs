using System.Net;

namespace Folio.Server.Extensions;

public sealed class APIException(HttpStatusCode status, string message) : Exception(message)
{
    public HttpStatusCode Status { get; } = status;
}
