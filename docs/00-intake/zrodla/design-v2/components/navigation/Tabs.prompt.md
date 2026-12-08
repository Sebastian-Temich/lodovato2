Primary in-page navigation for role dashboards (admin has 17 tabs with icons; B2B 4; production 4 bold).

```jsx
<Tabs fullWidth tabs={[{value:'dashboard',label:'Pulpit',icon:'LayoutDashboard'},{value:'catalog',label:'Katalog',icon:'ShoppingBag'}]}>
  {(active) => active === 'dashboard' ? <Dashboard/> : <Catalog/>}
</Tabs>
<Tabs variant="bold" fullWidth tabs={[{value:'z',label:'Zasilenie',icon:'Plus'},{value:'m',label:'Mroźnia',icon:'Snowflake'}]} />
```
