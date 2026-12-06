<!-- P2 -->
## Authorization? Only for buttons!
*Fixed on: 23/11/2026*

[Website](https://discohook.app) | [Discord](https://discohook.app/discord)

Discohook is a website mainly used to design cool messages and send them with webhooks. It's widely used among servers for this. It also has a utils bot to do this from your Discord server directly. The site and bot are [open source](https://github.com/discohook/discohook).

![Website](assets/discohook1.png)

While poking at the utils bot (which is called Discohook Utils), I noticed that there's a command for getting a webhook information called `/webhook info webhook:string show-url:boolean`. The handler does the following:

```ts - packages/bot-rw/src/commands/webhooks/webhookInfo.ts
export const webhookInfoCallback: ChatInputAppCommandCallback = async (ctx) => {
  const webhookId = ctx.getStringOption("webhook").value;
  const showUrl = ctx.getBooleanOption("show-url")?.value ?? false;
  const webhook = showUrl
    ? // if we're going to need the URL right away, bother with the possible extra fetch
      await getWebhook(ctx.client, webhookId)
    : await ctx.client.api.webhooks.get(webhookId);

  const tokenAccessible = webhook.application_id
    ? !!parseApplicationsValue()[webhook.application_id]
    : webhook.type === WebhookType.Incoming;

  const embeds = [getWebhookInfoEmbed(webhook)];
  if (showUrl) {
    embeds.push(
      getWebhookUrlEmbed(
        webhook,
        undefined,
        webhook.channel_id === ctx.interaction.channel.id
          ? ctx.interaction.channel.type
          : undefined,
        showUrl,
      ),
    );
  }

  if (
    !showUrl &&
    ctx.userPermissons.has(PermissionFlags.ManageWebhooks) &&
    !webhook.token &&
    !tokenAccessible
  ) {
    embeds[0]?.setFooter({
      // This basically just means that if another bot created the webhook and
      // lets you see the token then you can provide it yourself on the website.
      // But that's a little wordy and I'm not sure how many cases there are
      // where that's useful information for people.
      text: "Discohook cannot see this webhook's token, so it cannot be used unless you provide the URL manually. Try creating a new webhook with Discohook.",
    });
  }

  const components =
    !showUrl && ctx.userPermissons.has(PermissionFlags.ManageWebhooks)
      ? [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId(`a_webhook-info-use_${webhook.id}`)
              .setLabel("Use Webhook")
              .setDisabled(!webhook.token && !tokenAccessible)
              .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
              .setCustomId(`a_webhook-info-show-url_${webhook.id}`)
              .setLabel("Show URL (advanced)")
              .setDisabled(!webhook.token && !tokenAccessible)
              .setStyle(ButtonStyle.Secondary),
          ),
        ]
      : undefined;

  await ctx.reply({
    embeds,
    components,
    ephemeral: showUrl,
  });
}
```

The `getWebhook` and `getWebhookInfoEmbed` functions just creates embeds with the information of the webhook, while the `getWebhookUrlEmbed` creates an embed containing the full webhook URL (including the token) if `show-url` is true. I noticed that the functions that handle the two buttons created by this command have this two checks:

```ts - packages/bot-rw/src/commands/webhooks/webhookInfo.ts
// Don't allow using the command in DM
if (!guildId) {
    await ctx.reply({
      content: "This is a guild-only operation.",
      ephemeral: true,
    });
    return;
}

// Don't allow cross guild webhook references
if (!webhook.guild_id || webhook.guild_id !== guildId) {
    await ctx.reply({
      content: "This webhook belongs to a different server.",
      ephemeral: true,
    });
    return;
}
```

Meanwhile, the command itself didn't have it. Since webhooks are independent objects from channels and guilds, this means that I can extract the webhooks token of almost any server which has the Discohook utils bot (the bot asks for Manage Webhooks by design) from my own server by just having their ID, which is relatively easy to get as it's on the Discord API message object (Just right click on the webhook user -> copy user ID)

https://github.com/user-attachments/assets/af5b5d95-8d0b-4d06-94b1-a793cbf2ab10

Since it's a webhook, pinging `@everyone` in the message is possible.

One fun fact is that I noticed that the official Discord server (Discord Town Hall) was using this bot... and I was able to get the token from one of their webhooks!

![Nelly token lol](assets/discohook3.png)

A lot of e-gangsters, scammers and other bad people would *really love* to have this, as it's an official Discord server.

I also found this same flaw on the `/welcomer set` slash command (and its test button). Since these commands use the utils bot privileges to gather the webhook token and send messages, you can send messages with it.

On the website, the bot lets you configure actions that get invoked when something happens in the server (triggers). There's an action for sending messages through webhooks:

![Send message with webhook](assets/discohook4.png)

Setting a `webhookId` from other server and then using the test endpoint (`PUT /api/v1/guilds/$guildId/trigger-events/$triggerId`) also worked and sent a message using the foreign webhook. 

The dev fixed the issues quickly.