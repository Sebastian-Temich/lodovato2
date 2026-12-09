Staff identification at a shared POS device.

```jsx
<Dialog open maxWidth={448} title="Podaj PIN" titleAlign="center" titleStyle={{fontWeight:900,fontSize:20,textTransform:'uppercase'}}>
  <PinPad onSubmit={(p) => p === '1234'} />
</Dialog>
```
