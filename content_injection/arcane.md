<!-- P3 -->
## Emojis aren't my thing
*Fixed on: 11/11/2025*

[Website](https://arcane.bot) | [Discord](https://discord.gg/arcane)

Arcane is a bot mainly used for his leveling system. It has some other functions like custom commands, welcome/goodbye.

On a setting that lets you add an emoji, you can add a custom or default one:

![Reactions](assets/arcane1.png)

The emoji is sent raw on requests, in the `emote` field:

```json - schema.json
{
    "emojis":[
        {
            "emote":"<String>",
            "role":"",
            "type":"default",
            "role_id":"<Snowflake>"
        }
    ]
}
```

Being on the Welcome module, I noticed with custom emojis, every extra character that you add to the emoji ID (like `1489673649689722990x`) was getting rendered by the frontend:

```html
<img src="https://cdn.discordapp.com/emojis/1489673649689722990x.png">
```

I added a `"`, and it started to bug:

```html
<img src="https://cdn.discordapp.com/emojis/1489673649689722990" ".png"="">
```

So, I closed the img tag and started a new tag with anything that I want... and well:

![uh oh](assets/arcane2.png)

![get fucking pwned](assets/arcane3.png)

This was present on every module where you can select emojis.

I reported this to the dev, and he got upset because I used swear for the alert messages (yeah, absolutely dumb) and asked me for a better explanation... meanwhile, he fixed the issue without saying anything else.