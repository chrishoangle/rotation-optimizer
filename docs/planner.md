# Using the dinner planner

The planner is at https://chrishoangle.github.io/rotation-optimizer/app/.
Nothing to install, and nothing leaves the browser: the solver runs in the
page, and the event is saved on that computer as you work.

New to it? **Take the 2-minute tour** on the first screen. It walks through a
whole dinner on a copy, so it never changes your event. The example is the
STEW 2026 family dinner, seated as it ran, with every alum's name made up and
no contact details.

## The three places

**Your dinner** holds the guest list and the room.

- **+ Add alumni** and **+ Add fams** each open one box that reads what you
  paste: typed names, last year's seating chart with a column per round, or an
  alumni list with names and jobs. Emails are dropped. You see the people it
  read before they are added.
- Tap a person or table to change a name, field, interest, or special
  arrangement, such as a late arrival or stairs.
- Two alumni who share a field can host one table as a pair. If one leaves,
  the other keeps the table and nobody moves.
- **The night** holds the event name, rounds, date, and times.
- **Who sits where** shows one round or the whole night. Tables that changed
  are marked. In **Adjust**, tap two tables to swap them.

**Print** says what to print, how many pages, and why. After a change it lists
only the pages that changed.

**Run** is a full screen mode for a phone: the round, the clock, and one
button. **Something came up** turns any change into a list of people to tell.

After the last round, **Wrap up** gives the night in one line to copy, saves
the event for next year, and can start next year's dinner from this one.

**Share with a co-coordinator** makes a link that opens their own copy.
**Send to your phone** does the same for your phone. Neither link includes
student names. Anything removed or replaced can be undone for a few seconds.

Every option below is also in the full view, at the address ending in `#full`.

## From sign-ups to next year

1. Collect sign-ups. The planner gives a Google Apps Script that makes two
   Google Forms in your own account, one for alumni and one for students,
   with the same list of fields to tick (`templates/fields.txt`), so their
   answers match exactly and upload with no column matching. Or fill in the
   hosts and fams templates, upload any CSV (you pick which column holds
   what; email and phone columns are always dropped), or paste rows copied
   from a spreadsheet.
2. Add pairing rules if you need them: must meet, never meet, only in
   rounds (an alum who comes late or leaves early), stays with (an alum
   who stays at one fam's table all night), or needs step-free (an alum who
   only visits tables marked step-free).
3. Find the schedule. The page says how many pairings share an interest,
   and Why? next to any pairing explains it and lets you choose a different
   host, which becomes a must meet rule you can undo.
4. Print the seating chart, host cards, table tents, and run sheet, plus a
   backup packet with the whole schedule on paper, a plan summary for a
   director, runner sheets (each runner's tables, split by part of the
   room), and host badges. Fam tables can say where they are in the room
   ("by the stage"), which is printed on host cards, and whether they are
   step-free. Mark as printed also downloads a backup of the event file. The
   sidebar prints a two-page coordinator guide, volunteer role cards, and a
   privacy note.
5. Rehearse with Practice a cancellation first, which runs the night on a copy.
6. On the night, Run works on a phone. The extra night tools in the ⋯ menu add:
   - Room setup: put the tents out, walk the room with the setup sheet, and
     tick each table. If a fam is already sitting at another table, record
     the number they are at instead of moving the students.
   - Check-in for alumni (with Didn't show and Arrived late) and a count of
     students per fam.
   - Start and finish each round on a clock: time left, how late the night
     is running, when it will end, and an MC cue card with new times.
     Between rounds, tick each alum as they reach their table.
   - Who is where now and next, a search for anyone, cancellations, late
     alumni, and Not right? to keep an alum where they actually sat.
   - Re-plan now keeps finished rounds and the printed schedule wherever it
     can, then says who to send where (with a tick when each person is
     told), prints change slips, and lists exactly which pages to reprint.
   - A QR code opens a read-only "who is where" page on any volunteer's
     phone. The schedule travels inside the link after "#", so there is
     still no server, and it never includes student names.
   - At the end it asks what to change next year and adds it to the notes.
7. Hand off to next year downloads a folder with the event file (without
   student names or the night's changes), your notes for next year, and a
   log of what happened on the night.

The page keeps working with no internet after one visit, keeps the last
twelve versions in the browser, and can download a one-file offline copy of
itself.

Tags and interests are keywords separated by commas or semicolons. A tag
only adds to a score when a fam lists the exact same word, so the tool lists
every tag that has no match on the other side and offers one click fixes for
near misses such as pre-med and premed.

## Uneven counts

Host and fam counts do not need to match. With more fams than hosts, some
fams get an open table for a round. With more hosts than fams, some hosts
have no table for a round. A table hosted by two people is entered as one
host.

## The Python version

The same planner runs in Python with Streamlit, hosted at
https://rotation-optimizer.streamlit.app. Event files work in both. The hosted
copy sleeps when nobody has used it for a while, and takes a moment to wake.
To run it on your own computer:

```bash
pip install -e ".[app]"
streamlit run app/streamlit_app.py
```
