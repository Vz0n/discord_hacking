<!-- P3 -->
## 127.0.0.1 is the only internal address, right?
*Fixed on: ??/??/2026*

[Discord](https://discord.gg/brmtnpxbtg)

Assyst is a utility/fun Discord bot that provides image generation functions and utilities for programmers, like executing JavaScript code (in a sandbox, obviously). Some parts of it are [open source](https://github.com/Jacherr/assyst2).

It has a tag function, that lets you create static or dynamic tags by using function blocks 

```yaml - command description
tag: assyst's tag system (documentation: https://jacher.io/tags)

Aliases: t
Cooldown: 2 seconds
Access: Public
Usage:  -tag [subcommand|tag name] <arguments...>
Subcommands: 
    create: create a tag
    edit: edit a tag that you own
    delete: delete a tag that you own (server managers can delete any tag in the server)
    list: list tags in the server (or owned by a certain user in the server)
    info: get information about a tag in the server
    raw: get the raw content of a tag without parsing it
    search: search for tags in a server based on a query
    backup: retrieve a dump of all your owned tags in the current server
    copy: copy a tag to your clipboard (use tag paste to paste a copied tag)
    paste: paste the tag on your clipboard

Examples: None

Flags: None
```

Now, there are various functions, but the interesting one is `{download: <Url>}`. It just gets the content of the remote server and prints it out. So I tried to download `http://127.0.0.1` and:

![no opsec](assets/assyst1.png)

Then I tried with the Docker default gateway (`http://172.17.0.1`)... and it worked:

![OPSEC!!!!!](assets/assyst2.png)

Seems that this guy just did the naive solution of 

```rust sample.rs
if(hostname == "127.0.0.1"){
    error!("no internal addresses allowed."); 
}
```

Because the decimal version of the address (2130706433) was also bypassing that.

Now, I decided to send the request to my magical server and inspect the requests. I saw that the agent was "Assyst Eval" but nothing interesting at all. Then I decided to try for the metadata address `169.254.169.254` and... it showed something!

![the opsec is going too far](assets/assyst3.png)

At the `/latest/meta-data` endpoint were the magic things:

![stop with the opsec](assets/assyst4.png)

I got the address from the machine and I saw that it was hosted on Hetzner. So sending a request to `/hetzner/v1/metadata` would retrieve this in one shot. But Hetzner only serves machine metadata, not juicy things like initial settings with passwords or credentials, so there's nothing really interesting.  

I was going to stop there, but while testing requests to the Docker network, I noticed that there was a delay before returning something. I sent the request to my server which logs the user agent and address of the requests, and it showed this:

```bash - python3 app.py
vzon@vzon:~/oob$ python3 app.py 
 * Serving Flask app 'app'
 * Debug mode: off
WARNING: This is a development server. Do not use it in a production deployment. Use a production WSGI server instead.
 * Running on http://127.0.0.1:8000
Press CTRL+C to quit
agent: Assyst Eval
address: ff:ff:ff:ff
127.0.0.1 - - [01/Aug/2026 02:48:00] "GET / HTTP/1.1" 307 -
agent: Assyst Discord Bot (https://github.com/jacherr/assyst2)
address: dy.dx.dz.dt
127.0.0.1 - - [01/Aug/2026 02:48:10] "GET / HTTP/1.1" 307 -
```

So it seems that the first request is made by a proxy and if it can't get a response, it will fall back to the Assyst bot itself. That means the metadata thing was from the proxy and the Docker gateway was from the Assyst bot server, because the bot was taking a while to get the response from the later. Knowing this now, I can code this simple server:


```py
from flask import Flask, redirect, request, make_response

app = Flask(__name__)

@app.route("/", methods=["GET", "OPTIONS", "POST"])
def index():
    address = request.headers['X-Forwarded-For']

    if address == '<proxy address>':
        # Redirect to an unreachable address by the proxy, so it will fallback
        # to the bot itself if you want to.
        return redirect("http://255.255.255.255", 307)

    return redirect("http://127.0.0.1", 307)

app.run("127.0.0.1", 8000)
```

And now, I would get the ability to send a GET request to arbitrary addresses either as the proxy (pretty much the intended behavior) or the Assyst bot server and get the response.

![opsec guys](assets/assyst5.png)

The dev partially fixed it quickly in August, 2026. Didn't publish this at the moment because the dev took a big amount of time to completely fix the issue.

