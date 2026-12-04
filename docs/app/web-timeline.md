# Web timeline

This page explains the web timeline: how to sign in, what you can do there, how to download original files, and how to sign out.

The **web timeline** shows the family timeline in a web browser on a computer, a tablet or a phone. It is read-only. You see the same moments as in the app, but you cannot add or change anything. To add, edit, like or comment, use the app.

Every member can use the web timeline: the admin, partners and family members. Each server has its own web timeline. Only the members of that server can sign in.

The web timeline is on by default. The person who runs the server can turn it off with `KINLORE_WEB_TIMELINE=false` (see [Configuration](/self-hosting/configuration#web-timeline)). Then the sign-in page shows "404 Not Found".

The web timeline is in English. Other languages come later.

## Sign in

1. In a web browser, open the address of your server with `/login` at the end, for example `https://photos.example.com/login`. You can also open the address of the server and click **View the timeline in your browser**.
2. Type the email and the password of your Kinlore account. They are the same as in the app.
3. Optional: select **Keep me signed in for 30 days**. Do not select it on a computer that other people use.
4. Click **Sign in**.

### Check that it worked

The browser shows the timeline. The top of the page shows the name of the child and the age.

## How long you stay signed in

- Without **Keep me signed in for 30 days**, the browser signs you out after 2 hours without use.
- With **Keep me signed in for 30 days**, the browser keeps you signed in for 30 days.

The server owner can change the 2 hours. See [Environment variables](../self-hosting/configuration.md#web-timeline-sessions).

## What you can do

- **See the timeline.** The moments are in rows, newest first, and grouped by month. The web timeline loads more moments when you scroll down.
- **Choose a child.** Click the name of the child at the top of the page. The browser shows "Choose a child". To see several children together, click **Select several**, select the children, and click **Done**. **Select all** selects every child. **Clear** goes back to one child. The browser remembers the last child that you chose alone.
- **Filter the timeline.** Click **All**, **Photos**, **Videos**, **Stories**, **Milestones** or **Growth**. Click **Liked by me** to see only the moments that you liked. The browser does not keep the filter when you load the page again.
- **See the age.** When you scroll, a small label shows the age of each shown child at the date of the moments on the screen.
- **See look-back cards.** "On this day" and "Then and now" show at the top when no filter is on. See [Timeline and look-back](timeline-and-look-back.md#look-back-cards).
- **Open a moment.** Click a moment to see it on the full screen. Move to the next or the previous moment with the arrow keys, the buttons, or a swipe on a touch screen. Press **Esc** or the back button of the browser to close it.
- **Zoom a photo.** Use the mouse wheel or pinch, or double-click the photo. Drag the photo to move it while it is zoomed.
- **Play a video.** The video starts when you open it.
- **Read the details and the comments.** Click **Details**, or click the caption. The panel shows the date, who added the moment, the caption and the comments.
- **Download the original file** of a photo or a video. See [Download an original file](#download-an-original-file).
- **Share a link to a moment** with another member. See [Link to a moment](#link-to-a-moment).
- **Get the newest moments.** Click **Refresh**. When you come back to the browser tab after more than 5 minutes, the timeline loads again by itself.

The web timeline uses the time zone of the server for dates, ages and the look-back cards, not the zone of your computer or phone. The person who runs the server sets it; see [Time zone](/self-hosting/configuration#time-zone).

## What you cannot do

The web timeline cannot change anything on the server. You cannot:

- add photos, videos, stories, milestones or growth records;
- edit or delete a moment;
- like a moment. The web timeline shows the number of likes, and a filled heart on the moments that you liked;
- write a comment. The web timeline shows the comments, but it has no comment field.

Use the app for these things.

## Download an original file

The **Download** button is in the bottom bar of a photo or a video on the full screen.

1. Click a photo or a video to open it.
2. Click **Download**.
3. The browser saves the original file, with the name that it had on the phone that uploaded it.

The button shows only when you may download original files. The admin and partners always may. A family member may when the admin turned on **Download original files**. See [Family and permissions](family-and-permissions.md#permissions-of-a-family-member).

A large video can take a long time. When the download stops, for example because the network dropped, the browser can resume it. Open the list of downloads in the browser and click the resume button. The download continues where it stopped.

## Link to a moment

When a moment is open, the address in the browser ends with `/timeline?m=` and the moment ID, for example `https://photos.example.com/timeline?m=9b2f0c1e-…`.

- Copy the address and send it to another member. The link opens the timeline with that moment on the full screen.
- The other member must sign in first.
- A person who is not a member of the server cannot open the link.

## Sign out

1. Click **Sign out** at the top of the page.
2. The browser shows the sign-in page.

Sign out on a computer that other people use.

Signing out on the web does not sign you out in the app. It signs you out of this browser only: other browsers where you chose "Keep me signed in" stay signed in. To end your web sign-in in every browser, ask the admin (see [When your web sign-in ends](#when-your-web-sign-in-ends)).

## When your web sign-in ends

You must sign in again in these cases:

- You did not use the web timeline for 2 hours, and you did not select **Keep me signed in for 30 days**.
- 30 days have passed since you signed in with **Keep me signed in for 30 days**.
- You signed out.
- Your password changed. For example, the admin set a new password for you. See [Family and permissions](family-and-permissions.md#set-a-new-password-for-a-member).
- The admin removed you from the family.
- The server owner ended your web sign-ins with a command on the server.

The app does not show web sign-ins in its list of signed-in devices. To end your web sign-ins on all browsers, for example after you lost a computer, ask the server owner.

### For the server owner: end the web sign-ins of a member

Run this command on the server. Use the email address of the member:

::: code-group
```sh [Docker]
docker compose exec api php artisan kinlore:end-web-sessions anna@example.com
```
```sh [Host install]
cd /srv/kinlore/kinlore-api
sudo -u www-data php artisan kinlore:end-web-sessions anna@example.com
```
:::

To end the web sign-ins of every member, use `--all` in place of the email address. The command does not sign anybody out of the app. See [Commands](../reference/commands.md#kinlore-commands).

## Problems

- **"The email or the password is not correct."**: check the email and the password. They are the same as in the app. If you forgot your password, ask the admin to set a new one.
- **"Too Many Requests"** after a sign-in: the server allows 5 sign-in tries per minute from one network address, and 10 per minute for one email address. The app and the web count together. Wait one minute, then try again.
- **"Page Expired"** after you click **Sign in**: the sign-in page was open for too long. Load the page again, then sign in.
- **You come back to the sign-in page after each sign-in.** Use the address that starts with `https://`. When the server address starts with `https://`, the browser keeps the sign-in only on that address, not on a plain `http://` address.
- **The Download button does not show.** You do not have the permission to download original files. Ask the admin. Stories, milestones and growth records have no file, so they have no Download button.
- **The page shows "The timeline needs JavaScript."**: turn on JavaScript in the browser, then load the page again.
- **A video shows "Processing your video…"**: the server is still preparing the video. Wait and open it again later.
- **A video shows "Could not play this video."**: click **Try again**. If it still does not play, see [Troubleshooting](troubleshooting.md).
