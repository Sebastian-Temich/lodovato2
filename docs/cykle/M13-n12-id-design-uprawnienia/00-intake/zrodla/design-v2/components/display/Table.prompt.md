Tabular data (freezer stock, ledger, users, production history). Put numbers right-aligned with `tabular-nums`, weight 900.

```jsx
<Table columns={[{key:'flavor',label:'Smak'},{key:'qty',label:'Ilość',align:'right'}]}
       rows={[{flavor:'Pistacja',qty:12},{flavor:'Śmietanka',qty:8}]} />
```
