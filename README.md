## My Discord ecosystem hacking adventures

This is a collection of security writeups of bugs that I found across various popular (and not so popular) apps/bots in the Discord ecosystem, and sometimes in Discord itself. I started to search in 2024 after [xyzeva](https://eva.ac/) with [No Text To Speech](https://www.youtube.com/@NoTextToSpeech) showcased how some popular bots had stupid vulnerabilities.

By viewing the repo, you should get how it's structured. Every folder's name is a class of bug and its contents are the apps where I found that type of bug. The file contains an explanation on how the bug works. The fix date in every case/writeup follows the `DD/MM/YYYY` format. 

It's interesting that there were previous people hunting for bugs in specific apps (like Carl or Dyno), and nobody caught some bugs that are here. Many of them were really easy to find and exploit.

> Yes, the cringe repo name is intentional btw

## About exploitation attempts in the wild

As far as I know, I'm the only one who got all of this. If you suspect that somebody exploited a vulnerability in this repo before the fix date, contact me with proofs. 

## FAQs that may arise

#### Did you get paid?

Yes, I got bounties from various developers. The rewards range from premium subs to Discord Nitro and real money.

#### Isn't this illegal?

Yes and no. Legally speaking, I'm in a grey area, but far away from legal stuff; would you take actions against somebody who is responsibly disclosing a potential security issue to you? If your answer is "yes" without even viewing logs to watch what I did and/or viewing my behavior (like, if I was demanding for a bounty to disclose the issue or starting to create drama just because you told me that what I reported isn't an vulnerability at all), then sincerely go fuck yourself.

#### Aren't you scared of Discord?

You may ask this because you saw what happened with [BotGhost in 2025](https://www.youtube.com/watch?v=gKtqAYbGvPs), and the answer is no. I highly doubt that Discord would even care about this.

#### Do you have a team or something?

No, I work completely alone as stated above the FAQs section. I don't want to team with other people also.

## Final disclaimer

Everything here was responsibly disclosed and testing was kept to what was necessary. Don't use any of this to exploit live systems and do mischievous stuff, you **will** get in a real trouble and I'm not going to be responsible for that misuse. 

![POCK](/pock.gif)

*The assets (videos, images) are made by me and all rights are reserved.*
