# North Star Bakery — Touchstone 4

The four original Touchstone Task 2 pages retain their shared Touchstone 3 visual design. Touchstone 4 adds `script.js` to Products and Contact: save and remove favorites, restore favorites and request type using localStorage, prefill item details from favorites, and show JavaScript validation errors beside form fields. All original bakery media is retained. This is a front-end course prototype; no orders or personal data are sent to a server.

## Preview in GitHub Codespaces

Open the repository in Codespaces, then run in its terminal:

```bash
python3 -m http.server 8000
```

Select port 8000 in the **Ports** panel and open the forwarded address. Start at `index.html`. No framework or installation is needed. The site uses relative paths, so keep the four HTML files, `styles.css`, and the `images/` and `media/` folders together in the repository root.

The existing business details are examples for the fictional client scenario.

## Test the interactive feature

1. On Products, save two favorites. The count and item list update. Remove one or clear the list to test the other states.
2. Save two again, refresh Products, and confirm they remain saved. Click **Use favorites in a pre-order** and check that item details are filled with the saved names.
3. Choose Event or large order, refresh Contact, and confirm the request type remains selected.
4. Submit with missing name or an invalid email. Field errors should appear and the page should not navigate. Correct the inputs and select a request type; a valid request shows a confirmation without sending personal data.
