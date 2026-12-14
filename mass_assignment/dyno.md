<!-- P3 -->
## This message should not be here... or actually yes?
*Fixed on: 03/01/2024*

[Website](https://dyno.gg) | [Discord](https://discord.gg/dyno)

You must already known Dyno, so I'll skip his presentation. But in summary is another widely used multi-purpose bot.

On the dashboard, there is a module called Auto responder:

![Autoresponder](assets/dyno1.png)

When you edit an already created auto response, this request is sent to `/api/server/:guild_id/autoresponder/edit/:responder_id`:

```json - schema.json
{
    "command":{
        "command":"<String>",
        "response":"<String>",
        "type":"OneOf<message|embed|reaction>",
        "allowedChannels":{
            "channels":"Array<Snowflake>"
        },
        "ignoredChannels":{
            "channels":"Array<Snowflake>"
        },
        "allowedRoles":{
            "roles":"Array<Snowflake>"
        },
        "ignoredRoles":{
            "roles":"Array<Snowflake>"
        },
        "reactions":{
            "reactions":"Array<String>"
        },
        "wildcard":"<Boolean>",
        "guildId":":guild_id",
        "embed":"<DiscordEmbed>",
        "cooldown":"<Integer>",
        "choices":"Array<Choices>",
        "createdAt":"<Date>",
        "updatedAt":"<Date>"
    }
}
```

As you may already guess, the `guildId` attribute was not filtered in this request, allowing you to change the guild that the auto response belongs to. As this module is enabled by default, I had a good chance to put several autoresponses with wildcards like "a*" and a funny message or something else to cause havoc across servers. I tested it on some guilds:

![Example 1](assets/dyno2.png)

I reported this, and the Dyno team fixed it quickly... guess because it was only a day ago since [this video from No Text To Speech with xyzeva](https://www.youtube.com/watch?v=VFpWScRJ6Ac)

![Fixed response](assets/dyno3.png)

Why that guess? Because I found other vulnerabilities like this one but less harmful, and I reported them a very long time ago after this, but the devs seems that were too lazy/busy to fix them in a short/normal time span. Or maybe they only get highly responsive on high severity issues (which is a common thing).