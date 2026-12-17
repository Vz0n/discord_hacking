<!-- P2 -->
## Let's roleplay that I delete your server
*Fixed on: ??/??/2026*

[Website](https://trident.bot) | [Discord](https://trident.bot/support)

It's a roleplay server management bot that it seems to be mainly made for Roblox roleplay games.

So, I saw a module called Leave of Absences (LOA) that allow users to basically say that they won't be available in a span of time:

![Leave Of Absences](assets/trident1.png)

To save settings, a `PATCH` request is sent to `https://api.trident.bot/guilds/:guild_id/all` with the following JSON:

```json
{
    "leaveModule":{
        "enabled":true,
        "leaveApproveDenyChannelID":":snowflake",
        "leaveLogChannelID":":snowflake",
        "onLeaveRoleID":":snowflake"
    }
}
```

The API indeed validated that the channels belonged to my server, but the only validation made for the `onLeaveRoleID` field (the bot will give this role to whoever is under a LOA state) was that it only needs to be a string. So I putted the same payload to give myself a role on other server (`../../../../../guilds/{guild.id}/members/{my.id}/roles/{role.id}`) and when accepting the LOA request:

https://github.com/user-attachments/assets/537ffcc3-495d-48dc-a5ac-a6ac9b81e8a5

Moreover, when the LOA state ends (can be ended prematurely), the bot will send a `DELETE` request with the same tampered input. That means that I can also delete anything that the bot has access to (and also do things like removing the bot itself from a server). 

The only "bad" thing of this is that it leaves a fingerprint of the vulnerable function, so it was pretty easy to trace back:

![alt text](assets/trident3.png)

I firstly reported it on June, 2026, but a month after the report and acknowledge from the devs, the bug was still here, so I decided to leave the server (shouldn't have done that). But it got fixed several months later.

> The devs of this bot are pretty inactive, that's the reason why it took so long to get it patched.
