# Locksmiths

**Status: a preview since 1.68.0** (Settings → Preview). It plays all the way through, with a
plain look and no sound. Part of [#86](https://github.com/gebertjm/Pocket-PWA/issues/86).

Two locksmiths' shops face each other across a very narrow street. You work out how a lock is
put together from the way it refuses to open, and then you build one for the shop opposite.

This page doesn't give away any lock that the game comes with.

## Rules

- **A lock has four or five pins.** Press them in any order. One that holds stays up, and the
  lock opens when they're all up and holding.
- **One slip drops every pin, and that was one try.** Tries are what's counted, not presses.
- **The lid says which parts are inside, and not which pins they're on.**

Part | What it does | What you see
--- | --- | ---
Rod | Pressing one pin knocks a certain other pin down, if it's up | That pin falls
Stop | One pin won't move until a certain other is up | It's stuck. It doesn't say what it waits for
Spring | One pin drops at the second press after it, so it's only safe in the last two | That pin falls, just as with a rod
False catch | One pin only holds if a certain other was up first | Nothing, until they're all up and it stays shut

- **The fair number** is how many tries a careful player takes on that lock, on average. It
  runs from 2 to 6. That player is a program which never forgets anything, so it may turn out
  to be too strict for people.
- **Giving up** is offered after two tries, or six on the lock of the day and a friend's locks.
  It counts as five tries more than were taken, so that it never pays.

## What there is

- **Six to learn on.** The first has two parts, and the next two bring in one more each.
- **The lock of the day**, the same for everybody, with one go at it. It comes from the date.
- **The bench.** Fit up to one of each part, on four or five pins. It says at once when nobody
  could open the lock, and otherwise its fair number and how many orders open it. It goes on
  your shelf, ready to send, once you've opened it yourself.
- **Swaps.** Send up to three locks in a message, and get as many back. The first go at each
  counts, and the lower total wins. The reply holds every press, so you can watch how a friend
  got on with your lock, with its lid off.
- **More locks**, made up on the spot for as long as anybody likes.

## The numbers behind it

- There are 66,551 ways to fit the pins with none or one of each part. About 46,400 have
  two parts or more and can be opened, in 697 shapes if it doesn't matter which pin is which.
- On five pins with every part, a player who takes everything at face value needs three times
  as many tries as the careful one, and so does one who only guesses. Over three locks, the
  careful one beats the first of those about four times in five. That's why a swap is three.
- The issue's first rule was that a wrong press knocks some pins down and you carry on. On
  paper, guessing did about as well as thinking, so one slip drops them all.

## Still to come

1. Samples of the look and the sound, and then the finished look.
2. A shelf of old locks by four makers, parts to be earned, and out of Preview.
3. Six pins, a second false catch and a lock with two keyholes.

A link that opens a lock straight away would need checking on a real iPhone first, where the
installed app and Safari keep separate saves.
