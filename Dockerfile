# .NET SDK build stage: restore + publish
FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build
WORKDIR /app
COPY Folio.Server/Folio.Server.csproj ./Folio.Server/
RUN dotnet restore ./Folio.Server/Folio.Server.csproj
COPY Folio.Server/ ./Folio.Server/
RUN dotnet publish ./Folio.Server/Folio.Server.csproj -c Release -o /app/publish --no-restore

# Client build stage: Vite + pnpm (Alpine)
FROM node:22-alpine AS client-build
WORKDIR /app/Folio.Client
COPY Folio.Client/ ./
RUN npm install -g pnpm@12.18.0 && pnpm install && pnpm exec tsc -b && pnpm exec vite build

# Runtime stage: minimal Alpine ASP.NET runtime (ICU)
FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine
WORKDIR /app
RUN apk add --no-cache icu-libs
COPY --from=build /app/publish .
COPY --from=client-build /app/Folio.Server/wwwroot/ /app/wwwroot
ENV ASPNETCORE_ENVIRONMENT=Production DOTNET_RUNNING_IN_CONTAINER=true DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false
ENTRYPOINT ["sh","-c","export ASPNETCORE_URLS=\"http://+:${PORT:-5000}\";dotnet Folio.Server.dll"]