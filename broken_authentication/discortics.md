<!-- P2 -->
## A ticket for anything!
*Fixed on: 01/12/2026*

[Website](https://discortics.com) | [Discord](https://discord.gg/discortics)

Discortics is a multi-purpose bot with several features like automations, levels, anti-bot verification and economy just like other bots + support for agents through MCP.

![Portal](assets/discortics1.png)

When you log-in, the OAuth2 implicit grant is used. So when the application is authorized, Discord redirects you with a fresh Bearer token to `https://discortics.com/callback/#access_token=<token>&token_type=Bearer&expires_in=...`. This page then issues a `POST` to `https://api.discortics.com/v2/signin` with the following data:

```json payload.json
{
    "token":"<BearerToken>",
    "skipServers":false,
    "tracking":"<AnalyticsData>"
}
```

If the token is valid, the server answers with this:

```json response.json
{
    "message":"Successful",
    "servers":"Array<Guild>",
    "status":200,
    "token":"<JWT>",
    "user":"<PartialUser>"
}
```

A JWT that can be used to interact with the Discortics API is exchanged with the Bearer token provided by Discord. Something that I can ask myself is: does this check if the provided Bearer token was actually issued by the Discortics application? and welp, the endpoint didn't check that.

Since a Bearer token is issued after the OAuth2 code exchange made by an application (or directly if you use the implicit grant, as you saw), this means that any other 3rd party application can issue a JWT for the Discortics API by using their own bearers. The scopes used by the application are `guilds` and `identify`, but by setting the field `skipServers` to `true` I can reduce the required scopes to just `identify`.

Now, I can create a simple website that asks you to authorize my application just to get your public Discord information, mints a Discortics JWT when you authorize it and do things like creating a giveaway in one of your servers:

https://github.com/user-attachments/assets/460023a4-6a97-4d6d-b97f-5d72c40e1d95

The dashboard of the bot has some protections if something like this was possible tho; on several modules that can give roles you aren't allowed to give roles with high privileges like administrator, but still you can do things like giving yourself permissions to use commands of the bot like `/ban` or create an automation that modifies channels.

The dev fixed it quickly.
