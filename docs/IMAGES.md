# Why the image does not attach itself

## The hard limit

LinkedIn's share URL cannot attach an image. There is no parameter for it and no setting that
turns it on. The only way to place an image into a post programmatically is the Community
Management API, which requires LinkedIn partner approval.

What happens instead depends on whether the post has a LinkURL.

**Post has a LinkURL.** LinkedIn fetches that article and builds the preview card from the
article's own Open Graph tags. The image you see is whatever `og:image` that page declares. Your
ImageURL column has no effect on it at all. This is the good case: the visual is automatic
and the person does nothing.

**Post has no LinkURL.** The composer opens empty. The person has to attach an image by hand.
Nothing can change that.

So if a post has both a LinkURL and an ImageURL, LinkedIn shows the article's OG image and
ignores yours. That is working correctly, it is just rarely what people expect.

## What ImageURL is actually for

Two jobs, both of them inside the tool rather than on LinkedIn:

1. It shows the visual in the email, so people can see what they are about to share
2. On graphic-only posts, it is the file they need to download and attach

The share page shows a **Save the image** button for any post with an ImageURL, plus a preview of
the image above the copy. That makes the manual attach one tap instead of a hunt back through the
email.

## Practical guidance

**Give every post a LinkURL.** It is the only path to an automatic visual. If the story exists on
your own site, link it and let the OG tag do the work.

**Check the OG image before you trust it.** Paste the article URL into LinkedIn's Post Inspector
at `linkedin.com/post-inspector`. It shows exactly what LinkedIn will render and lets you clear
a stale cache. If a card looks wrong or blank, that tool tells you why.

**Graphic-only posts cost real effort.** On desktop: save, then drag into the composer. On
mobile: save to photos, switch to the LinkedIn app, tap the image icon, find it. Expect a lower
completion rate than link posts, because that is four steps where a link post has zero.

**If a visual matters more than the article,** the better move is usually a link post to a page
whose OG image is the graphic you wanted, rather than a native image post.
