<script setup>
import { watchEffect } from 'vue'
import content from '../content.json'
import { setMeta } from '../seo'

const invite = content.contact.discordInvite

watchEffect(() => {
  setMeta(`Discord · ${content.meta.siteName}`, 'How to get in touch for questions, reports or feedback about the content.')
})
</script>

<template>
  <section class="hero">
    <h1>Contact me</h1>
    <p class="tagline">
      Questions, feedback or something about a writeup? Want to just talk? The best place to reach me is my Discord server.
    </p>
  </section>
  <section class="contact-body">
    <a
      class="contact-discord"
      :href="invite || undefined"
      :target="invite ? '_blank' : undefined"
      :rel="invite ? 'noopener noreferrer' : undefined"
      :aria-disabled="invite ? undefined : 'true'"
    >
      Join the Discord server
    </a>
  </section>
  <p class="tagline">
    If you prefer to contact me privately you can send a friend request, my Discord username is "vz0n" (247463596169101313)
  </p>
</template>
