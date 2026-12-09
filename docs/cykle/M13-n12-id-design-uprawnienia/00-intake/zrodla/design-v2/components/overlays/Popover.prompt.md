Small anchored panel opened by click.

```jsx
<Popover trigger={<Button variant="brand" block size="sm" icon="ShoppingCart">Dodaj do zamówienia</Button>} width={256}>
  {(close) => <QuantityPicker onConfirm={close} />}
</Popover>
```
