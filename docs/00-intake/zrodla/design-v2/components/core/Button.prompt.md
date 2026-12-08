Primary action control — every Lodowato button is bold uppercase with 0.05em tracking; use `brand` for the main CTA on a screen.

```jsx
<Button variant="brand" size="lg" block>ZALOGUJ SIĘ</Button>
<Button variant="logout" size="sm" icon="LogOut">Wyloguj</Button>
<Button variant="outline" icon="Plus">Dodaj</Button>
```

Variants: default (black), brand (black + shadow-lg → xl on hover), peach (peach + 2px hairline border), outline (hover → peach fill), secondary (peach), ghost, link, destructive (red), logout (black → red on hover). Sizes: sm, default, lg, icon. Copy labels are Polish and written in caps (or rely on the CSS uppercase).
