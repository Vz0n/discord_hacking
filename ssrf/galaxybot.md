<!-- P2 -->
## The proxy is getting very sus
*Fixed on: 12/05/2026*

[Website](https://galaxybot.app) | [Discord](https://galaxybot.app/go/discord)

It's a bot whose features are focused to server management. It has tickets, moderation tools, support utils, suggestions and guild protection.

His dashboard seems pretty cool. They have an organization-like web infrastructure where a SSO (Single Sign-On) which handles the login with Discord is used to access to the servers and teams management dashboard.

![Dashboard](assets/galaxybot1.png)

While saving settings on the dashboard, I noticed that there were some modules whose settings structure is different to others. The Welcomer module was one of those and this `POST` request is sent to `/api/user/servers/[guild_id]/modules/welcome` when you save its settings:

```jsonc - schema.json
{
    "enabled":"<Boolean>",
    "removeOldRolesEnabled":"<Boolean>",
    "dmMessage":{
        "enabled":"<Boolean>",
        "description":null
    },
    "join":{
        "enabled":"<Boolean>",
        "channelID":"<Snowflake>",
        "embed":{
            "title":"<String>",
            "description":"<String>",
            "footerImageURL":"<URL>",
            "thumbnailURL":"<URL>"
        }    
    }
    // [... snip]
}
```

The `join.embed.footerImageURL` and `join.embed.thumbnailURL` became to my eyes, as every valid HTTPS url that were introduced was being transformed into `https://ext-images-01.galaxybot.app/file/proxy/[sha256]/[url]` by the backend. So I putted the URL of my server and I got the respective signed URL for it, to which I can send a `GET` and inspect the request that the proxy makes:

```http - netcat
vzon@vzon:~/oob$ nc -s 127.0.0.1 -lvnp 8000
Listening on 127.0.0.1 8000
Connection received on 127.0.0.1 49700
GET /awo HTTP/1.0
Host: 127.0.0.1:8000
Connection: close
accept: application/json, text/plain, */*
user-agent: ****
accept-encoding: gzip, br
... [snip]
```

Trying to point a record directly to internal addresses didn't work, but I saw that the HTTP client that they were using follows redirects by default, so, what would happen if I redirect this to an internal address? We can make this simple Python server for that purpose:

```python - redirect.py
from flask import Flask, redirect, request, Response

app = Flask(__name__)

@app.route("/awo")
def index():
    return redirect("http://<address>:<port>", 301)

app.run("127.0.0.1", 8000)
```

While trying redirect to `127.0.0.1` I noticed that the server throws 404 if an error occurs in the request. Every common port was throwing an error, but from some extra info that I gathered, I knew that this was using clusters, so there must be containers... and when I tried to send a request to `172.17.0.1` (Docker default network) I got the response from https://galaxybot.app.

Now; I focused on searching for internal services, and I noticed that the server will take ~3 seconds to answer with a 404 if the address is unreachable and < 1 second if it actually exists but the port is closed or `status_code >= 400`, and that this proxy can reach every address inside of `172.16.0.0/12`. With this I started searching the subnets and found some interesting internal services running.

![ConvertX at some container](assets/galaxybot2.png)

> One thing that I didn't look into, is trying to send requests to the bot's clusters; the dashboard uses them to gather information from the server and make actions like sending messages.  

The devs fixed it real quick after I reported it.

