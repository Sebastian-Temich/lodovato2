Modal form or confirmation (Add flavor, Production batch, Assign driver).

```jsx
<Dialog open={open} onOpenChange={setOpen} title="Nowa partia — Pistacja"
  footer={<><Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button><Button variant="brand">Zapisz</Button></>}>
  …fields…
</Dialog>
```

Heavy modals restyle the title: `titleStyle={{fontWeight:900,textTransform:'uppercase',fontSize:20}}`.
