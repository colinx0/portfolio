# Making it cooler and more technical

The test for each idea: does it show real engineering, does it belong to a music box, and does it still
work on a phone, on mute and with reduced motion? "Stronger version" is the idea after its problems were fixed.

## Twenty ideas

| # | Idea | What goes wrong | Stronger version |
|---|---|---|---|
| 1 | Waveform display | A decorative graph with no meaning, blank on mute | Read the real audio output, and put it in a panel you choose to open |
| 2 | Physical model of each steel tine | Hard to hear the difference, costs battery | Keep the current three-wave model and *explain* it where people can see it |
| 3 | WebGL paper with light and fibres | Softens text, drains laptops, fights the flat ink look | Leave it out, or bake it into a still texture |
| 4 | Punch your own notes into the strip | Dragging the strip already uses the mouse there, and the tune is lost on reload | A click punches and a drag pulls. The tune lives in the link, so it can be shared with no server |
| 5 | Hide a message in the punches | Nobody finds it | Only worth it as a bonus, after everything else |
| 6 | Search everything with Ctrl+K | Every developer tool has one, and shortcuts are invisible | Add a visible button, search inside courses and tech stacks, and let the strip travel to the result |
| 7 | Play notes from the keyboard | Single-letter shortcuts clash with typing and assistive tech | Would need its own mode, so not now |
| 8 | Paper dots with physics | A busy effect that covers the page | Dots collect in the box under the strip, pile up against the crank, and sleep when still |
| 9 | A 3D music box | Half a megabyte, and it competes with the strip | Leave it out: the page already *is* the box |
| 10 | Link skills to the work that used them | Guessing the links would be dishonest | Match them from the listed tech stacks only, and show nothing when there is no match |
| 11 | Run real algorithms you can hear | A generic sorting demo, unrelated to the person | One for each course, on a board of punched holes, where every step plays a note |
| 12 | Colours that follow the time of day | Surprising, and weakens the palette | Keep the night switch |
| 13 | See how the site works, live | Turns into a fake dashboard | Hidden until asked for, with measured numbers only |
| 14 | See other visitors' cursors | Needs a server, empty most of the time, privacy questions | Shared tune links (4) give the social part for free |
| 15 | A chatbot that answers for you | Costs money and can invent facts about you | Search (6) answers with your own words |
| 16 | GitHub activity as a melody | Rate limits, and quiet months look bad | Leave out until there is a history worth playing |
| 17 | Paper that bends with speed | Makes text unreadable and some people sick | Move the loose dots (8) instead of the words |
| 18 | Save your name as a sound file | Recording live audio is slow and picks up other sounds | Render it offline, faster than real time, straight to WAV |
| 19 | Phone vibration on each punch | iPhones do not support it, and it annoys on a scroll | Leave it out |
| 20 | A long opening sequence | Delays the content every visit | Let the name being punched drop its own paper dots, while the page is already usable |

## What was built

**4, 6, 8, 10, 11, 13 and 18**, with the good parts of 1 (inside 13) and 20 (inside 8).

They do not compete, because each one has its own place and moment: the band (4), a dialog (6), the empty
box under the strip (8), the skill notes (10), the course panel (11), a panel under the header (13) and the
name form (18). Nothing here needs a server, a new library or a download.

The rest were left out for one of three reasons: they need a server or a key (14, 15, 16), they hurt
reading or battery life (3, 9, 17), or something built already covers them (2, 5, 7, 12, 19).
