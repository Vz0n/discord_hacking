<!-- P2 -->
## The guest watcher 
*Fixed on: 25/11/2026*

[Website](https://rover.link) | [Discord](https://discord.gg/TDBaxDEsa4)

RoVer is a Discord bot made by Imaginary Menagerie for Roblox-user based verification. It's used across several Roblox Discord servers and it's very sensitive on the privacy topic.

![Portal](assets/rover1.png)

There's a page for Privacy & Consent, which lets you pick which bots and servers can see your linked Roblox account:

![Privacy & Consent](assets/rover2.png)

I noticed that when you gave consent to a bot and view this page, the frontend will make a `GET` to `https://registry.rover.link/discord-user/{user.id}`, which answers with the typical Discord API `/users/{user.id}` response. The frontend uses this to show the bot's username and avatar:

```json - schema.json
{
  "id": "[int]",
  "username": "[str]",
  "avatar": "[str]",
  "discriminator": "[int]",
  "public_flags": "[int]",
  "flags": "[int]",
  "bot": "[bool]",
  "banner": "[str]",
  "accent_color": "[int]",
  "global_name": "[str]",
  "avatar_decoration_data": "[DecorationData]",
  "collectibles": "list[Collectible]",
  "display_name_styles": "list[DisplayNameStyle]",
  "banner_color": "[int]",
  "clan": "[PartialGuild]",
  "primary_guild": "[Guild]"
}
```

Appending an encoded `#` (`%23`) didn't change the response. Given that it's indeed a request to the Discord API using the bot token I tried to redirect the request to `/guilds/{guild.id}` (with `1111111111111111%2f%2e%2e%2f%2e%2e%2fguilds%2f{guild.id}`)... and I got the respective guild object. Injecting a query string to filter searches was also working but I had to append a fragment to the end because there was already another query string getting appended by the backend (i.e., to get the guilds with the bot in shard 0: `1111111111111111%2f%2e%2e%2f%2e%2e%2fusers%2f@me%2fguilds%3fshard=0%23`).

https://github.com/user-attachments/assets/47f57f51-8653-48eb-a0b2-4856734ac261

Seems that whatever server is running this was decoding the path parameter and then, concatening it raw to a Discord API request.

I can send a `GET` to anything that the bot can see and grab the response, and this request doesn't even need authentication (any anonymous user can fetch it). But there's a significant catch... and it's that this bot doesn't have the Message Content privileged intent.

![No message content for u](assets/rover3.png)

Empty message content, attachments and embeds as you see. So I can only see the own messages from the bot (logs) or messages that mention it. The permissions by default only include Manage Server, Channels, Roles and Messages, so I was a *bit* limited on this.

The devs fixed it quickly.