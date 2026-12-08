/* @ds-bundle: {"format":4,"namespace":"LodowatoDesignSystem_3fea07","components":[{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"Alert","sourcePath":"components/display/Alert.jsx"},{"name":"Badge","sourcePath":"components/display/Badge.jsx"},{"name":"Card","sourcePath":"components/display/Card.jsx"},{"name":"CardHeader","sourcePath":"components/display/Card.jsx"},{"name":"CardTitle","sourcePath":"components/display/Card.jsx"},{"name":"CardDescription","sourcePath":"components/display/Card.jsx"},{"name":"CardContent","sourcePath":"components/display/Card.jsx"},{"name":"CardFooter","sourcePath":"components/display/Card.jsx"},{"name":"Progress","sourcePath":"components/display/Progress.jsx"},{"name":"Separator","sourcePath":"components/display/Separator.jsx"},{"name":"Skeleton","sourcePath":"components/display/Skeleton.jsx"},{"name":"Table","sourcePath":"components/display/Table.jsx"},{"name":"ConnectionStatus","sourcePath":"components/feedback/ConnectionStatus.jsx"},{"name":"Toast","sourcePath":"components/feedback/Toast.jsx"},{"name":"Checkbox","sourcePath":"components/forms/Checkbox.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"Label","sourcePath":"components/forms/Label.jsx"},{"name":"RadioGroup","sourcePath":"components/forms/RadioGroup.jsx"},{"name":"Select","sourcePath":"components/forms/Select.jsx"},{"name":"Switch","sourcePath":"components/forms/Switch.jsx"},{"name":"Textarea","sourcePath":"components/forms/Textarea.jsx"},{"name":"ToggleGroup","sourcePath":"components/forms/ToggleGroup.jsx"},{"name":"ActionTile","sourcePath":"components/lodowato/ActionTile.jsx"},{"name":"AppHeader","sourcePath":"components/lodowato/AppHeader.jsx"},{"name":"FlavorTile","sourcePath":"components/lodowato/FlavorTile.jsx"},{"name":"KPICard","sourcePath":"components/lodowato/KPICard.jsx"},{"name":"PageHero","sourcePath":"components/lodowato/PageHero.jsx"},{"name":"PinPad","sourcePath":"components/lodowato/PinPad.jsx"},{"name":"StatusBadge","sourcePath":"components/lodowato/StatusBadge.jsx"},{"name":"SummaryTile","sourcePath":"components/lodowato/SummaryTile.jsx"},{"name":"Accordion","sourcePath":"components/navigation/Accordion.jsx"},{"name":"Collapsible","sourcePath":"components/navigation/Collapsible.jsx"},{"name":"Tabs","sourcePath":"components/navigation/Tabs.jsx"},{"name":"AlertDialog","sourcePath":"components/overlays/AlertDialog.jsx"},{"name":"Calendar","sourcePath":"components/overlays/Calendar.jsx"},{"name":"Dialog","sourcePath":"components/overlays/Dialog.jsx"},{"name":"DropdownMenu","sourcePath":"components/overlays/DropdownMenu.jsx"},{"name":"Popover","sourcePath":"components/overlays/Popover.jsx"},{"name":"Sheet","sourcePath":"components/overlays/Sheet.jsx"},{"name":"Tooltip","sourcePath":"components/overlays/Tooltip.jsx"}],"sourceHashes":{"components/core/Button.jsx":"63558e5867ef","components/core/Icon.jsx":"f621ea8c9a15","components/display/Alert.jsx":"6cbbd383913c","components/display/Badge.jsx":"65badc530d68","components/display/Card.jsx":"e0fc566fd6d2","components/display/Progress.jsx":"51f75c6e1fdd","components/display/Separator.jsx":"e7f4454a6aec","components/display/Skeleton.jsx":"a900e7ce0d0b","components/display/Table.jsx":"f8010458c209","components/feedback/ConnectionStatus.jsx":"79dc4c99b737","components/feedback/Toast.jsx":"f8d9dbc48bf0","components/forms/Checkbox.jsx":"b488d2d019ee","components/forms/Input.jsx":"63516df7a550","components/forms/Label.jsx":"a17fcf1f5a64","components/forms/RadioGroup.jsx":"604edcf032fd","components/forms/Select.jsx":"b9e6f30a1a35","components/forms/Switch.jsx":"9398c0612f02","components/forms/Textarea.jsx":"e98f69521a2a","components/forms/ToggleGroup.jsx":"63e2d9093461","components/lodowato/ActionTile.jsx":"25a8f32b1083","components/lodowato/AppHeader.jsx":"91c1db8927a7","components/lodowato/FlavorTile.jsx":"f3c7fe30b885","components/lodowato/KPICard.jsx":"918a7b534890","components/lodowato/PageHero.jsx":"ebac14a6fd9e","components/lodowato/PinPad.jsx":"baa04fc49b6d","components/lodowato/StatusBadge.jsx":"8c5bca919ec6","components/lodowato/SummaryTile.jsx":"f3d1520cdbc5","components/navigation/Accordion.jsx":"55a33ffe84d2","components/navigation/Collapsible.jsx":"2640c9a8614a","components/navigation/Tabs.jsx":"288ac61a5513","components/overlays/AlertDialog.jsx":"c7bc7cbd8344","components/overlays/Calendar.jsx":"a1ad4a3f01b8","components/overlays/Dialog.jsx":"f14194a3e441","components/overlays/DropdownMenu.jsx":"669425488683","components/overlays/Popover.jsx":"2c7cb389aaaa","components/overlays/Sheet.jsx":"e519d2f6835c","components/overlays/Tooltip.jsx":"d01e67830016","ui_kits/craftos/Admin.jsx":"bedb31f8e00d","ui_kits/craftos/AdminV2.jsx":"1ca9a061e286","ui_kits/craftos/B2B.jsx":"fd4499aaf3f6","ui_kits/craftos/B2BV2.jsx":"3427a32dd4f4","ui_kits/craftos/Driver.jsx":"b58d689ce158","ui_kits/craftos/Layout.jsx":"0d7225c8c781","ui_kits/craftos/Login.jsx":"6a2a3a667485","ui_kits/craftos/Logistics.jsx":"fef0b9a97ab5","ui_kits/craftos/LogisticsV2.jsx":"18b9df9184e7","ui_kits/craftos/MobileShell.jsx":"03ea0fa97753","ui_kits/craftos/POS.jsx":"2648bfdfb499","ui_kits/craftos/POSV2.jsx":"4824786dc9ad","ui_kits/craftos/Pending.jsx":"11c8b5128e5d","ui_kits/craftos/Production.jsx":"e4759d811aee","ui_kits/craftos/ProductionV2.jsx":"d81b915086b2","ui_kits/craftos/ShellV2.jsx":"22fd25ea41be","ui_kits/craftos/Warehouse.jsx":"36ccb406a272","ui_kits/craftos/WarehouseV2.jsx":"2c9994f89dd6","ui_kits/craftos/tweaks-panel.jsx":"d259e3a86f73"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.LodowatoDesignSystem_3fea07 = window.LodowatoDesignSystem_3fea07 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/core/Icon.jsx
try { (() => {
/** Renders a Lucide icon by PascalCase name. Requires the lucide UMD script (window.lucide) on the page. */
function Icon({
  name,
  size = 16,
  strokeWidth = 2,
  color = 'currentColor',
  className,
  style
}) {
  const L = typeof window !== 'undefined' ? window.lucide : null;
  const node = L && (L.icons && L.icons[name] || L[name]);
  if (!node || !Array.isArray(node)) {
    return /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      className: className,
      style: {
        display: 'inline-block',
        width: size,
        height: size,
        flexShrink: 0,
        ...style
      }
    });
  }
  const children = node[0] === 'svg' ? node[2] : node;
  return /*#__PURE__*/React.createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: className,
    style: {
      flexShrink: 0,
      ...style
    },
    "aria-hidden": "true"
  }, children.map(([tag, attrs], i) => React.createElement(tag, {
    key: i,
    ...attrs
  })));
}
Object.assign(__ds_scope, { Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Button({
  variant = 'default',
  size = 'default',
  block = false,
  icon,
  iconRight,
  loading = false,
  className,
  children,
  type = 'button',
  ...rest
}) {
  const iconSize = size === 'lg' ? 16 : 16;
  const renderIcon = i => typeof i === 'string' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: i,
    size: iconSize
  }) : i;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    className: cx('ldw-btn', 'ldw-btn--' + variant, size !== 'default' && 'ldw-btn--' + size, block && 'ldw-btn--block', className)
  }, rest), loading ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "Loader2",
    size: iconSize,
    className: "ldw-spin"
  }) : icon && renderIcon(icon), children, iconRight && renderIcon(iconRight));
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/display/Alert.jsx
try { (() => {
const ICONS = {
  default: 'Info',
  destructive: 'AlertCircle',
  error: 'AlertCircle',
  warning: 'AlertTriangle',
  info: 'Info'
};
const TINT = {
  error: 'hsl(var(--brand-red))',
  warning: 'var(--status-amber)',
  info: 'var(--status-blue)'
};
function Alert({
  variant = 'default',
  title,
  icon,
  children,
  action,
  className
}) {
  const ic = icon === null ? null : icon || ICONS[variant];
  return /*#__PURE__*/React.createElement("div", {
    role: "alert",
    className: ['ldw-alert', 'ldw-alert--' + variant, className].filter(Boolean).join(' ')
  }, ic && (typeof ic === 'string' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: ic,
    size: variant === 'default' || variant === 'destructive' ? 16 : 20,
    color: TINT[variant]
  }) : ic), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, title && /*#__PURE__*/React.createElement("div", {
    className: "ldw-alert__title"
  }, title), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14
    }
  }, children)), action);
}
Object.assign(__ds_scope, { Alert });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Alert.jsx", error: String((e && e.message) || e) }); }

// components/display/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Badge({
  variant = 'default',
  icon,
  className,
  style,
  children,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("span", _extends({
    className: ['ldw-badge', 'ldw-badge--' + variant, className].filter(Boolean).join(' '),
    style: style
  }, rest), icon && (typeof icon === 'string' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 12
  }) : icon), children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Badge.jsx", error: String((e && e.message) || e) }); }

// components/display/Card.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Card({
  variant = 'default',
  interactive = false,
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('ldw-card', variant === 'strong' && 'ldw-card--strong', variant === 'elevated' && 'ldw-card--elevated', interactive && 'ldw-card--interactive', className)
  }, rest));
}
function CardHeader({
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('ldw-card__header', className)
  }, rest));
}
function CardTitle({
  icon,
  className,
  children,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("h3", _extends({
    className: cx('ldw-card__title', className)
  }, rest), icon && (typeof icon === 'string' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 20
  }) : icon), children);
}
function CardDescription({
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("p", _extends({
    className: cx('ldw-card__desc', className)
  }, rest));
}
function CardContent({
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('ldw-card__content', className)
  }, rest));
}
function CardFooter({
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('ldw-card__footer', className)
  }, rest));
}
Object.assign(__ds_scope, { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Card.jsx", error: String((e && e.message) || e) }); }

// components/display/Progress.jsx
try { (() => {
function Progress({
  value = 0,
  height = 16,
  color,
  className
}) {
  const v = Math.max(0, Math.min(100, value));
  return /*#__PURE__*/React.createElement("div", {
    role: "progressbar",
    "aria-valuenow": v,
    className: ['ldw-progress', className].filter(Boolean).join(' '),
    style: {
      height
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      transform: 'translateX(-' + (100 - v) + '%)',
      background: color
    }
  }));
}
Object.assign(__ds_scope, { Progress });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Progress.jsx", error: String((e && e.message) || e) }); }

// components/display/Separator.jsx
try { (() => {
function Separator({
  orientation = 'horizontal',
  color,
  style
}) {
  const s = orientation === 'horizontal' ? {
    height: 1,
    width: '100%'
  } : {
    width: 1,
    alignSelf: 'stretch'
  };
  return /*#__PURE__*/React.createElement("div", {
    role: "separator",
    className: "ldw-sep",
    style: {
      ...s,
      background: color,
      ...style
    }
  });
}
Object.assign(__ds_scope, { Separator });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Separator.jsx", error: String((e && e.message) || e) }); }

// components/display/Skeleton.jsx
try { (() => {
function Skeleton({
  width = '100%',
  height = 16,
  radius,
  className,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: ['ldw-skeleton', className].filter(Boolean).join(' '),
    style: {
      width,
      height,
      borderRadius: radius,
      ...style
    }
  });
}
Object.assign(__ds_scope, { Skeleton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Skeleton.jsx", error: String((e && e.message) || e) }); }

// components/display/Table.jsx
try { (() => {
function Table({
  columns = [],
  rows = [],
  compact = false,
  className
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ldw-table-wrap"
  }, /*#__PURE__*/React.createElement("table", {
    className: ['ldw-table', compact && 'ldw-table--compact', className].filter(Boolean).join(' ')
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, columns.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.key,
    style: {
      textAlign: c.align || 'left',
      width: c.width
    }
  }, c.label)))), /*#__PURE__*/React.createElement("tbody", null, rows.map((r, i) => /*#__PURE__*/React.createElement("tr", {
    key: r.id ?? i
  }, columns.map(c => /*#__PURE__*/React.createElement("td", {
    key: c.key,
    style: {
      textAlign: c.align || 'left'
    }
  }, c.render ? c.render(r) : r[c.key])))))));
}
Object.assign(__ds_scope, { Table });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/display/Table.jsx", error: String((e && e.message) || e) }); }

// components/feedback/ConnectionStatus.jsx
try { (() => {
function ConnectionStatus({
  status = 'offline'
}) {
  const online = status === 'online';
  return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '8px 16px',
      textAlign: 'center',
      fontSize: 14,
      fontWeight: 500,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      background: online ? 'var(--status-green)' : 'var(--status-orange)',
      color: '#fff',
      fontFamily: 'var(--font-sans)'
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: online ? 'Wifi' : 'WifiOff',
    size: 16
  }), online ? 'Połączenie przywrócone' : 'Tryb offline — dane mogą być nieaktualne');
}
Object.assign(__ds_scope, { ConnectionStatus });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/ConnectionStatus.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Toast.jsx
try { (() => {
function Toast({
  title,
  description,
  variant = 'default',
  onClose,
  action
}) {
  return /*#__PURE__*/React.createElement("div", {
    role: "status",
    className: 'ldw-toast' + (variant === 'destructive' ? ' ldw-toast--destructive' : '')
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gap: 4
    }
  }, title && /*#__PURE__*/React.createElement("div", {
    className: "ldw-toast__title"
  }, title), description && /*#__PURE__*/React.createElement("div", {
    className: "ldw-toast__desc"
  }, description)), action, onClose && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ldw-dialog__close",
    style: {
      right: 8,
      top: 8
    },
    onClick: onClose,
    "aria-label": "Zamknij"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "X",
    size: 16
  })));
}
Object.assign(__ds_scope, { Toast });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Toast.jsx", error: String((e && e.message) || e) }); }

// components/forms/Checkbox.jsx
try { (() => {
function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  label,
  id
}) {
  const [inner, setInner] = React.useState(defaultChecked);
  const on = checked ?? inner;
  const toggle = () => {
    if (disabled) return;
    const n = !on;
    setInner(n);
    onCheckedChange && onCheckedChange(n);
  };
  const box = /*#__PURE__*/React.createElement("button", {
    type: "button",
    role: "checkbox",
    id: id,
    "aria-checked": on,
    "aria-disabled": disabled,
    "data-state": on ? 'checked' : 'unchecked',
    className: "ldw-check",
    onClick: toggle
  }, on && /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "Check",
    size: 16
  }));
  if (!label) return box;
  return /*#__PURE__*/React.createElement("span", {
    className: "ldw-choice",
    onClick: e => {
      if (e.target === e.currentTarget || e.target.tagName === 'SPAN') toggle();
    }
  }, box, /*#__PURE__*/React.createElement("span", null, label));
}
Object.assign(__ds_scope, { Checkbox });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Checkbox.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Input({
  size = 'default',
  icon,
  trailing,
  className,
  style,
  ...rest
}) {
  const pad = size === 'xl' ? 56 : 36;
  const input = /*#__PURE__*/React.createElement("input", _extends({
    className: cx('ldw-input', size !== 'default' && 'ldw-input--' + size, className),
    style: {
      ...(icon ? {
        paddingLeft: pad
      } : null),
      ...(trailing ? {
        paddingRight: 48
      } : null),
      ...style
    }
  }, rest));
  if (!icon && !trailing) return input;
  const iSize = size === 'xl' ? 24 : 16;
  return /*#__PURE__*/React.createElement("div", {
    className: "ldw-input-wrap"
  }, icon && /*#__PURE__*/React.createElement("span", {
    className: "ldw-input-icon",
    style: {
      left: size === 'xl' ? 16 : 12
    }
  }, typeof icon === 'string' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: iSize
  }) : icon), input, trailing);
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/Label.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Label({
  caps = false,
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", _extends({
    className: ['ldw-label', caps && 'ldw-label--caps', className].filter(Boolean).join(' ')
  }, rest));
}
Object.assign(__ds_scope, { Label });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Label.jsx", error: String((e && e.message) || e) }); }

// components/forms/RadioGroup.jsx
try { (() => {
function RadioGroup({
  options = [],
  value,
  defaultValue,
  onValueChange,
  direction = 'column'
}) {
  const [inner, setInner] = React.useState(defaultValue);
  const cur = value ?? inner;
  return /*#__PURE__*/React.createElement("div", {
    role: "radiogroup",
    style: {
      display: 'flex',
      flexDirection: direction,
      gap: direction === 'row' ? 16 : 8
    }
  }, options.map(o => {
    const opt = typeof o === 'string' ? {
      value: o,
      label: o
    } : o;
    const on = cur === opt.value;
    const pick = () => {
      if (opt.disabled) return;
      setInner(opt.value);
      onValueChange && onValueChange(opt.value);
    };
    return /*#__PURE__*/React.createElement("span", {
      key: opt.value,
      className: "ldw-choice",
      onClick: pick
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      role: "radio",
      "aria-checked": on,
      "aria-disabled": opt.disabled,
      "data-state": on ? 'checked' : 'unchecked',
      className: "ldw-radio"
    }), /*#__PURE__*/React.createElement("span", null, opt.label));
  }));
}
Object.assign(__ds_scope, { RadioGroup });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/RadioGroup.jsx", error: String((e && e.message) || e) }); }

// components/forms/Select.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Select({
  options = [],
  placeholder,
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("select", _extends({
    className: ['ldw-select', className].filter(Boolean).join(' ')
  }, rest), placeholder && /*#__PURE__*/React.createElement("option", {
    value: "",
    disabled: true
  }, placeholder), options.map(o => typeof o === 'string' ? /*#__PURE__*/React.createElement("option", {
    key: o,
    value: o
  }, o) : /*#__PURE__*/React.createElement("option", {
    key: o.value,
    value: o.value,
    disabled: o.disabled
  }, o.label)));
}
Object.assign(__ds_scope, { Select });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Select.jsx", error: String((e && e.message) || e) }); }

// components/forms/Switch.jsx
try { (() => {
function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  label
}) {
  const [inner, setInner] = React.useState(defaultChecked);
  const on = checked ?? inner;
  const toggle = () => {
    if (disabled) return;
    const n = !on;
    setInner(n);
    onCheckedChange && onCheckedChange(n);
  };
  const sw = /*#__PURE__*/React.createElement("button", {
    type: "button",
    role: "switch",
    "aria-checked": on,
    "aria-disabled": disabled,
    "data-state": on ? 'checked' : 'unchecked',
    className: "ldw-switch",
    onClick: toggle
  }, /*#__PURE__*/React.createElement("span", null));
  if (!label) return sw;
  return /*#__PURE__*/React.createElement("span", {
    className: "ldw-choice"
  }, sw, /*#__PURE__*/React.createElement("span", {
    onClick: toggle
  }, label));
}
Object.assign(__ds_scope, { Switch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Switch.jsx", error: String((e && e.message) || e) }); }

// components/forms/Textarea.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Textarea({
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("textarea", _extends({
    className: ['ldw-textarea', className].filter(Boolean).join(' ')
  }, rest));
}
Object.assign(__ds_scope, { Textarea });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Textarea.jsx", error: String((e && e.message) || e) }); }

// components/forms/ToggleGroup.jsx
try { (() => {
function ToggleGroup({
  options = [],
  value,
  defaultValue,
  onValueChange
}) {
  const [inner, setInner] = React.useState(defaultValue);
  const cur = value ?? inner;
  return /*#__PURE__*/React.createElement("div", {
    role: "group",
    className: "ldw-toggle-group"
  }, options.map(o => {
    const opt = typeof o === 'string' ? {
      value: o,
      label: o
    } : o;
    return /*#__PURE__*/React.createElement("button", {
      key: opt.value,
      type: "button",
      className: "ldw-toggle",
      "data-state": cur === opt.value ? 'on' : 'off',
      onClick: () => {
        setInner(opt.value);
        onValueChange && onValueChange(opt.value);
      }
    }, opt.label);
  }));
}
Object.assign(__ds_scope, { ToggleGroup });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/ToggleGroup.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/ActionTile.jsx
try { (() => {
function ActionTile({
  icon = 'IceCream',
  label,
  description,
  highlight = false,
  onClick
}) {
  return /*#__PURE__*/React.createElement("div", {
    role: "button",
    tabIndex: 0,
    className: 'ldw-action' + (highlight ? ' ldw-action--hl' : ''),
    onClick: onClick
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: 16,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
      background: highlight ? '#000' : 'hsl(var(--brand-peach))'
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 28,
    color: highlight ? '#fff' : '#000'
  })), /*#__PURE__*/React.createElement("h3", {
    style: {
      fontWeight: 900,
      fontSize: 14,
      lineHeight: 1.25,
      textTransform: 'uppercase',
      letterSpacing: '.025em',
      color: '#000'
    }
  }, label), description && /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12,
      lineHeight: 1.25,
      color: 'hsl(var(--muted-foreground))',
      marginTop: 4
    }
  }, description));
}
Object.assign(__ds_scope, { ActionTile });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/ActionTile.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/AppHeader.jsx
try { (() => {
function AppHeader({
  role = 'ADMINISTRATOR',
  userName,
  onLogout
}) {
  return /*#__PURE__*/React.createElement("header", {
    className: "ldw-header"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ldw-header__inner"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 20,
      lineHeight: '28px',
      fontWeight: 900,
      letterSpacing: '-0.025em',
      color: '#000',
      flexShrink: 0
    }
  }, "LODOWATO"), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 24,
      width: 1,
      background: 'hsl(var(--brand-black) / .2)',
      flexShrink: 0
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '.05em',
      color: '#000',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, role)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 16
    }
  }, userName && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      fontWeight: 500,
      color: 'hsl(var(--brand-black) / .7)'
    }
  }, userName), /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "logout",
    size: "sm",
    icon: "LogOut",
    onClick: onLogout
  }, "Wyloguj"))));
}
Object.assign(__ds_scope, { AppHeader });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/AppHeader.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/FlavorTile.jsx
try { (() => {
const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'];
function FlavorTile({
  name,
  color = '#FEF3C7',
  onClick
}) {
  const light = LIGHT.includes(String(color).toUpperCase());
  return /*#__PURE__*/React.createElement("div", {
    role: "button",
    tabIndex: 0,
    className: "ldw-flavor",
    style: {
      background: color
    },
    onClick: onClick
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)'
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "IceCream",
    size: 32,
    color: light ? '#000' : '#fff'
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 18,
      fontWeight: 900,
      textTransform: 'uppercase',
      letterSpacing: '.025em',
      textAlign: 'center',
      color: light ? '#000' : '#fff'
    }
  }, name));
}
Object.assign(__ds_scope, { FlavorTile });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/FlavorTile.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/KPICard.jsx
try { (() => {
const TONES = {
  default: {
    bg: 'hsl(var(--brand-peach))',
    fg: '#000'
  },
  amber: {
    bg: 'var(--status-amber-100)',
    fg: 'var(--status-amber-700)'
  },
  blue: {
    bg: 'var(--status-blue-100)',
    fg: 'var(--status-blue-700)'
  },
  red: {
    bg: 'hsl(var(--brand-red) / .1)',
    fg: 'hsl(var(--brand-red))'
  }
};
function KPICard({
  icon = 'Package',
  label,
  value,
  tone = 'default',
  onClick
}) {
  const t = TONES[tone] || TONES.default;
  return /*#__PURE__*/React.createElement("div", {
    className: 'ldw-card ldw-card--strong',
    onClick: onClick,
    style: {
      padding: 16,
      cursor: onClick ? 'pointer' : undefined,
      transition: 'box-shadow 150ms'
    },
    onMouseEnter: e => onClick && (e.currentTarget.style.boxShadow = 'var(--shadow-md)'),
    onMouseLeave: e => e.currentTarget.style.boxShadow = ''
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 40,
      height: 40,
      borderRadius: 'var(--radius-lg)',
      background: t.bg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 20,
    color: t.fg
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '.05em',
      color: 'hsl(var(--muted-foreground))',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, label), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 18,
      lineHeight: '28px',
      fontWeight: 900,
      color: t.fg
    }
  }, value))));
}
Object.assign(__ds_scope, { KPICard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/KPICard.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/PageHero.jsx
try { (() => {
function PageHero({
  title,
  description,
  size = 'md',
  children
}) {
  const big = size === 'lg';
  return /*#__PURE__*/React.createElement("div", {
    className: "ldw-hero",
    style: {
      padding: big ? 32 : 24
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0,
      flex: '1 1 320px'
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: big ? 30 : 24,
      lineHeight: big ? '36px' : '32px',
      fontWeight: 900,
      letterSpacing: '-0.025em',
      textTransform: 'uppercase',
      color: '#000'
    }
  }, title), description && /*#__PURE__*/React.createElement("p", {
    style: {
      marginTop: big ? 8 : 4,
      fontSize: 16,
      lineHeight: '24px',
      fontWeight: 500,
      color: 'hsl(var(--brand-black) / .7)',
      textWrap: 'pretty'
    }
  }, description)), children && /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      flexShrink: 0
    }
  }, children)));
}
Object.assign(__ds_scope, { PageHero });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/PageHero.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/PinPad.jsx
try { (() => {
function PinPad({
  length = 4,
  error = false,
  onSubmit,
  onCancel
}) {
  const [pin, setPin] = React.useState('');
  const [err, setErr] = React.useState(false);
  const isErr = error || err;
  const digit = d => {
    if (pin.length < length) {
      setPin(pin + d);
      setErr(false);
    }
  };
  const submit = () => {
    const ok = onSubmit ? onSubmit(pin) : true;
    if (ok === false) {
      setErr(true);
    }
    setPin('');
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 24,
      padding: '16px 0',
      fontFamily: 'var(--font-sans)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12
    }
  }, Array.from({
    length
  }).map((_, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "ldw-pin-dot",
    "data-filled": !!pin[i],
    "data-error": isErr
  }, pin[i] ? '●' : ''))), isErr && /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'hsl(var(--brand-red))',
      fontWeight: 700,
      fontSize: 14,
      textTransform: 'uppercase',
      letterSpacing: '.025em'
    }
  }, "B\u0142\u0119dny PIN"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 80px)',
      gap: 12
    }
  }, keys.map((k, i) => k === '' ? /*#__PURE__*/React.createElement("div", {
    key: i
  }) : k === 'del' ? /*#__PURE__*/React.createElement(__ds_scope.Button, {
    key: i,
    variant: "outline",
    className: "ldw-pin-key",
    style: {
      height: 80
    },
    disabled: !pin.length,
    onClick: () => setPin(pin.slice(0, -1))
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "Delete",
    size: 24
  })) : /*#__PURE__*/React.createElement(__ds_scope.Button, {
    key: i,
    variant: "outline",
    className: "ldw-pin-key",
    style: {
      height: 80
    },
    onClick: () => digit(k)
  }, k))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      width: '100%'
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "outline",
    style: {
      flex: 1,
      height: 48
    },
    onClick: () => {
      setPin('');
      onCancel && onCancel();
    }
  }, "Anuluj"), /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "brand",
    style: {
      flex: 1,
      height: 48
    },
    disabled: pin.length !== length,
    onClick: submit
  }, "Zatwierd\u017A")));
}
Object.assign(__ds_scope, { PinPad });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/PinPad.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/StatusBadge.jsx
try { (() => {
const MAP = {
  submitted: ['Złożone', 'var(--status-amber)', '#fff', 'Clock'],
  accepted: ['Przyjęte do realizacji', 'var(--status-blue)', '#fff', 'CheckCircle'],
  ready_for_dispatch: ['Spakowane', 'var(--status-indigo)', '#fff', 'Package'],
  in_route: ['W dostawie', 'var(--status-violet)', '#fff', 'Truck'],
  delivered: ['Dostarczone', 'var(--status-emerald)', '#fff', 'CheckCircle'],
  partial: ['Dostarczone częściowo', 'var(--status-orange)', '#fff', 'AlertTriangle'],
  cancelled: ['Anulowane', 'hsl(var(--muted))', 'hsl(var(--muted-foreground))', 'XCircle'],
  rejected: ['Odrzucone', 'hsl(var(--destructive))', 'hsl(var(--destructive-foreground))', 'XCircle']
};
function StatusBadge({
  status = 'submitted',
  showIcon = false,
  label
}) {
  const [text, bg, fg, ic] = MAP[status] || MAP.submitted;
  return /*#__PURE__*/React.createElement("span", {
    className: "ldw-badge",
    style: {
      background: bg,
      color: fg
    }
  }, showIcon && /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: ic,
    size: 12
  }), label || text);
}
Object.assign(__ds_scope, { StatusBadge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/StatusBadge.jsx", error: String((e && e.message) || e) }); }

// components/lodowato/SummaryTile.jsx
try { (() => {
function SummaryTile({
  icon = 'Package',
  label,
  value,
  unit = 'szt',
  highlight = false
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      borderRadius: 'var(--radius-lg)',
      border: '1px solid ' + (highlight ? 'hsl(var(--brand-black) / .4)' : 'hsl(var(--brand-black) / .1)'),
      padding: 10,
      background: highlight ? 'hsl(var(--brand-peach) / .3)' : 'hsl(var(--card))'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      color: 'hsl(var(--muted-foreground))',
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 16
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 10,
      textTransform: 'uppercase',
      fontWeight: 700,
      letterSpacing: '.05em',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, label)), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 20,
      lineHeight: '28px',
      fontWeight: 900,
      fontVariantNumeric: 'tabular-nums'
    }
  }, value, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: 'hsl(var(--muted-foreground))'
    }
  }, unit)));
}
Object.assign(__ds_scope, { SummaryTile });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/lodowato/SummaryTile.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Accordion.jsx
try { (() => {
function Accordion({
  items = [],
  multiple = false,
  defaultOpen = []
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const toggle = v => setOpen(o => o.includes(v) ? o.filter(x => x !== v) : multiple ? [...o, v] : [v]);
  return /*#__PURE__*/React.createElement("div", null, items.map(it => {
    const isOpen = open.includes(it.value);
    return /*#__PURE__*/React.createElement("div", {
      key: it.value,
      className: "ldw-acc__item"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "ldw-acc__trigger",
      "data-state": isOpen ? 'open' : 'closed',
      onClick: () => toggle(it.value)
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        minWidth: 0
      }
    }, it.title), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
      name: "ChevronDown",
      size: 16
    })), isOpen && /*#__PURE__*/React.createElement("div", {
      className: "ldw-acc__content"
    }, it.content));
  }));
}
Object.assign(__ds_scope, { Accordion });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Accordion.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Collapsible.jsx
try { (() => {
function Collapsible({
  trigger,
  children,
  defaultOpen = false,
  open,
  onOpenChange
}) {
  const [inner, setInner] = React.useState(defaultOpen);
  const isOpen = open ?? inner;
  const toggle = () => {
    setInner(!isOpen);
    onOpenChange && onOpenChange(!isOpen);
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-state": isOpen ? 'open' : 'closed'
  }, /*#__PURE__*/React.createElement("div", {
    onClick: toggle,
    style: {
      cursor: 'pointer'
    }
  }, typeof trigger === 'function' ? trigger(isOpen) : trigger), isOpen && children);
}
Object.assign(__ds_scope, { Collapsible });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Collapsible.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Tabs.jsx
try { (() => {
function Tabs({
  tabs = [],
  value,
  defaultValue,
  onValueChange,
  variant = 'default',
  fullWidth = false,
  children
}) {
  const [inner, setInner] = React.useState(defaultValue ?? (tabs[0] && tabs[0].value));
  const cur = value ?? inner;
  const listCls = ['ldw-tabs__list', fullWidth && 'ldw-tabs__list--full', variant === 'bold' && 'ldw-tabs__list--bold'].filter(Boolean).join(' ');
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "tablist",
    className: listCls,
    style: fullWidth ? {
      gridTemplateColumns: 'repeat(' + tabs.length + ', minmax(0,1fr))'
    } : undefined
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t.value,
    role: "tab",
    type: "button",
    className: "ldw-tabs__trigger",
    "data-state": cur === t.value ? 'active' : 'inactive',
    onClick: () => {
      setInner(t.value);
      onValueChange && onValueChange(t.value);
    }
  }, t.icon && (typeof t.icon === 'string' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: t.icon,
    size: 16
  }) : t.icon), t.label && /*#__PURE__*/React.createElement("span", null, t.label)))), typeof children === 'function' ? children(cur) : children);
}
Object.assign(__ds_scope, { Tabs });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Tabs.jsx", error: String((e && e.message) || e) }); }

// components/overlays/Calendar.jsx
try { (() => {
const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const DOW = ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'];
const same = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
function Calendar({
  value,
  onChange,
  minDate,
  today = new Date()
}) {
  const base = value || today;
  const [view, setView] = React.useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const first = (view.getDay() + 6) % 7;
  const days = [];
  for (let i = 0; i < 42; i++) days.push(new Date(view.getFullYear(), view.getMonth(), i - first + 1));
  const min = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : null;
  return /*#__PURE__*/React.createElement("div", {
    className: "ldw-cal"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ldw-cal__head"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ldw-cal__nav",
    onClick: () => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "ChevronLeft",
    size: 16
  })), /*#__PURE__*/React.createElement("span", null, MONTHS[view.getMonth()], " ", view.getFullYear()), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ldw-cal__nav",
    onClick: () => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "ChevronRight",
    size: 16
  }))), /*#__PURE__*/React.createElement("div", {
    className: "ldw-cal__grid"
  }, DOW.map(d => /*#__PURE__*/React.createElement("div", {
    key: d,
    className: "ldw-cal__dow"
  }, d)), days.map(d => /*#__PURE__*/React.createElement("button", {
    key: d.toISOString(),
    type: "button",
    className: "ldw-cal__day",
    disabled: min && d < min,
    "data-outside": d.getMonth() !== view.getMonth(),
    "data-today": same(d, today),
    "data-selected": same(d, value),
    onClick: () => onChange && onChange(d)
  }, d.getDate()))));
}
Object.assign(__ds_scope, { Calendar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/Calendar.jsx", error: String((e && e.message) || e) }); }

// components/overlays/Dialog.jsx
try { (() => {
function Dialog({
  open = true,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidth = 512,
  inline = false,
  showClose = true,
  titleAlign = 'left',
  titleStyle
}) {
  if (!open) return null;
  const close = () => onOpenChange && onOpenChange(false);
  const panel = /*#__PURE__*/React.createElement("div", {
    role: "dialog",
    "aria-modal": !inline,
    className: 'ldw-dialog' + (inline ? ' ldw-dialog--inline' : ''),
    style: {
      maxWidth
    }
  }, (title || description) && /*#__PURE__*/React.createElement("div", {
    className: "ldw-dialog__header",
    style: {
      textAlign: titleAlign
    }
  }, title && /*#__PURE__*/React.createElement("h2", {
    className: "ldw-dialog__title",
    style: titleStyle
  }, title), description && /*#__PURE__*/React.createElement("p", {
    className: "ldw-dialog__desc"
  }, description)), children, footer && /*#__PURE__*/React.createElement("div", {
    className: "ldw-dialog__footer"
  }, footer), showClose && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ldw-dialog__close",
    onClick: close,
    "aria-label": "Zamknij"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "X",
    size: 16
  })));
  if (inline) return panel;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "ldw-overlay",
    onClick: close
  }), panel);
}
Object.assign(__ds_scope, { Dialog });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/Dialog.jsx", error: String((e && e.message) || e) }); }

// components/overlays/AlertDialog.jsx
try { (() => {
function AlertDialog({
  open = true,
  onOpenChange,
  title,
  description,
  cancelLabel = 'Anuluj',
  actionLabel = 'Potwierdź',
  actionVariant = 'default',
  onAction,
  inline = false
}) {
  const close = () => onOpenChange && onOpenChange(false);
  return /*#__PURE__*/React.createElement(__ds_scope.Dialog, {
    open: open,
    onOpenChange: onOpenChange,
    inline: inline,
    showClose: false,
    title: title,
    description: description,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(__ds_scope.Button, {
      variant: "outline",
      onClick: close
    }, cancelLabel), /*#__PURE__*/React.createElement(__ds_scope.Button, {
      variant: actionVariant,
      onClick: () => {
        onAction && onAction();
        close();
      }
    }, actionLabel))
  });
}
Object.assign(__ds_scope, { AlertDialog });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/AlertDialog.jsx", error: String((e && e.message) || e) }); }

// components/overlays/DropdownMenu.jsx
try { (() => {
function DropdownMenu({
  trigger,
  items = [],
  align = 'end',
  label
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const h = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      position: 'relative',
      display: 'inline-block'
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: () => setOpen(!open)
  }, trigger), open && /*#__PURE__*/React.createElement("div", {
    role: "menu",
    className: "ldw-menu",
    style: {
      position: 'absolute',
      top: 'calc(100% + 4px)',
      zIndex: 50,
      [align === 'end' ? 'right' : 'left']: 0
    }
  }, label && /*#__PURE__*/React.createElement("div", {
    className: "ldw-menu__label"
  }, label), items.map((it, i) => it === 'separator' ? /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "ldw-menu__sep"
  }) : /*#__PURE__*/React.createElement("button", {
    key: i,
    type: "button",
    role: "menuitem",
    className: 'ldw-menu__item' + (it.danger ? ' ldw-menu__item--danger' : ''),
    onClick: () => {
      setOpen(false);
      it.onSelect && it.onSelect();
    }
  }, it.icon && /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: it.icon,
    size: 16
  }), it.label))));
}
Object.assign(__ds_scope, { DropdownMenu });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/DropdownMenu.jsx", error: String((e && e.message) || e) }); }

// components/overlays/Popover.jsx
try { (() => {
function Popover({
  trigger,
  children,
  open,
  onOpenChange,
  width = 288,
  align = 'center'
}) {
  const [inner, setInner] = React.useState(false);
  const isOpen = open ?? inner;
  const set = v => {
    setInner(v);
    onOpenChange && onOpenChange(v);
  };
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const h = e => {
      if (ref.current && !ref.current.contains(e.target)) set(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [isOpen]);
  const pos = align === 'start' ? {
    left: 0
  } : align === 'end' ? {
    right: 0
  } : {
    left: '50%',
    transform: 'translateX(-50%)'
  };
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      position: 'relative',
      display: 'inline-block',
      width: '100%'
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: () => set(!isOpen)
  }, trigger), isOpen && /*#__PURE__*/React.createElement("div", {
    className: "ldw-popover",
    style: {
      position: 'absolute',
      top: 'calc(100% + 4px)',
      width,
      ...pos
    }
  }, typeof children === 'function' ? children(() => set(false)) : children));
}
Object.assign(__ds_scope, { Popover });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/Popover.jsx", error: String((e && e.message) || e) }); }

// components/overlays/Sheet.jsx
try { (() => {
function Sheet({
  open = true,
  onOpenChange,
  title,
  description,
  children,
  footer,
  inline = false,
  width = 384
}) {
  if (!open) return null;
  const close = () => onOpenChange && onOpenChange(false);
  const panel = /*#__PURE__*/React.createElement("div", {
    role: "dialog",
    className: 'ldw-sheet' + (inline ? ' ldw-sheet--inline' : ''),
    style: inline ? undefined : {
      maxWidth: width
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, title && /*#__PURE__*/React.createElement("h2", {
    className: "ldw-sheet__title"
  }, title), description && /*#__PURE__*/React.createElement("p", {
    className: "ldw-dialog__desc"
  }, description)), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflow: 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, children), footer, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ldw-dialog__close",
    onClick: close,
    "aria-label": "Zamknij"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "X",
    size: 16
  })));
  if (inline) return panel;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "ldw-overlay",
    onClick: close
  }), panel);
}
Object.assign(__ds_scope, { Sheet });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/Sheet.jsx", error: String((e && e.message) || e) }); }

// components/overlays/Tooltip.jsx
try { (() => {
function Tooltip({
  content,
  children,
  side = 'top',
  maxWidth = 200
}) {
  const [show, setShow] = React.useState(false);
  const pos = side === 'top' ? {
    bottom: 'calc(100% + 4px)'
  } : {
    top: 'calc(100% + 4px)'
  };
  return /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'relative',
      display: 'inline-flex'
    },
    onMouseEnter: () => setShow(true),
    onMouseLeave: () => setShow(false)
  }, children, show && /*#__PURE__*/React.createElement("span", {
    role: "tooltip",
    className: "ldw-tooltip",
    style: {
      position: 'absolute',
      left: '50%',
      transform: 'translateX(-50%)',
      width: 'max-content',
      maxWidth,
      ...pos
    }
  }, content));
}
Object.assign(__ds_scope, { Tooltip });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/Tooltip.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Admin.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Tabs,
    KPICard,
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Badge,
    Button,
    Icon
  } = window.LodowatoDesignSystem_3fea07;
  const ADMIN_TABS = [['dashboard', 'Pulpit', 'LayoutDashboard'], ['freezer', 'Mroźnia', 'Snowflake'], ['b2b_orders', 'B2B', 'ShoppingCart'], ['pos_orders', 'POS', 'ClipboardList'], ['pos_overview', 'Stan POS', 'Eye'], ['products', 'Produkty', 'Package'], ['locations', 'Lokalizacje', 'MapPin'], ['matrix', 'Stan', 'Grid3X3'], ['dry_storage_admin', 'Mag. Suchy', 'Warehouse'], ['ledger', 'Dziennik', 'BookOpen'], ['adjustment', 'Korekty', 'Wrench'], ['safety', 'Bezpieczeństwo', 'Shield'], ['users', 'Użytkownicy', 'Users'], ['allocations', 'Alokacje', 'BarChart3'], ['routes', 'Trasy', 'Route'], ['cleanup', 'Porządkowanie', 'Sparkles'], ['pos_config', 'Konfig. POS', 'Settings']].map(([value, label, icon]) => ({
    value,
    label,
    icon
  }));
  const KPIS = [['Mroźnia PEŁNE', '142 szt', 'Snowflake', 'default', 'freezer'], ['Mroźnia RESZTKI', '18 szt', 'Snowflake', 'default', 'freezer'], ['Całkowity Stan', '231 szt', 'Package', 'default', 'matrix'], ['Wartość Magazynu', '24 860 PLN', 'Wallet', 'default', 'matrix'], ['B2B Złożone', '5', 'ShoppingCart', 'amber', 'b2b_orders'], ['B2B Przyjęte / W trasie', '3 / 2', 'ShoppingCart', 'default', 'b2b_orders'], ['POS Aktywne', '4', 'ClipboardList', 'blue', 'pos_orders'], ['Dostawy w trasie', '2', 'Truck', 'default', 'routes'], ['Braki Suche', '1', 'Warehouse', 'red', 'dry_storage_admin'], ['Alerty', '3', 'AlertTriangle', 'red', 'dashboard']];
  const ALERT_STYLE = {
    error: {
      border: 'hsl(var(--brand-red) / .3)',
      bg: 'hsl(var(--brand-red) / .05)',
      icon: 'AlertCircle',
      ic: 'hsl(var(--brand-red))',
      badge: ['Błąd', 'hsl(var(--brand-red))', '#fff']
    },
    warning: {
      border: 'rgb(245 158 11 / .3)',
      bg: 'var(--status-amber-50)',
      icon: 'AlertTriangle',
      ic: 'var(--status-amber)',
      badge: ['Ostrzeżenie', 'var(--status-amber)', '#fff']
    },
    info: {
      border: 'rgb(59 130 246 / .3)',
      bg: 'var(--status-blue-50)',
      icon: 'Info',
      ic: 'var(--status-blue)',
      badge: ['Informacja', 'hsl(var(--secondary))', '#000']
    }
  };
  const INIT_ALERTS = [{
    id: 1,
    type: 'error',
    time: '09:42, 5 gru',
    msg: 'Niski stan: Pistacja (1 kuweta)',
    loc: 'POS Rynek Sopot'
  }, {
    id: 2,
    type: 'warning',
    time: '08:15, 5 gru',
    msg: 'Dostawa częściowa — brak 2 szt. Mango sorbet',
    loc: 'Lodziarnia Molo'
  }, {
    id: 3,
    type: 'info',
    time: '07:30, 5 gru',
    msg: 'Korekta stanu: +3 szt. Śmietanka',
    loc: 'Mroźnia Centralna'
  }];
  function AlertsList({
    alerts,
    onResolve
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, null, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "AlertTriangle"
    }, "Aktywne Alerty"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))',
        marginTop: 4
      }
    }, "Powiadomienia systemowe o niskich stanach, cz\u0119\u015Bciowych dostawach i korektach.")), /*#__PURE__*/React.createElement(CardContent, null, alerts.length === 0 ? /*#__PURE__*/React.createElement("p", {
      style: {
        color: 'hsl(var(--muted-foreground))',
        textAlign: 'center',
        padding: '32px 0'
      }
    }, "Brak aktywnych alert\xF3w") : /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, alerts.map(a => {
      const s = ALERT_STYLE[a.type];
      return /*#__PURE__*/React.createElement("div", {
        key: a.id,
        style: {
          padding: 16,
          borderRadius: 12,
          border: '2px solid ' + s.border,
          background: s.bg,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 16
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          marginTop: 2
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: s.icon,
        size: 20,
        color: s.ic
      })), /*#__PURE__*/React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap'
        }
      }, /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: s.badge[1],
          color: s.badge[2]
        }
      }, s.badge[0]), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))'
        }
      }, a.time)), /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 500,
          marginTop: 4,
          fontSize: 16
        }
      }, a.msg), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 14,
          color: 'hsl(var(--muted-foreground))'
        }
      }, a.loc)), /*#__PURE__*/React.createElement(Button, {
        variant: "ghost",
        size: "icon",
        style: {
          width: 32,
          height: 32,
          color: 'hsl(var(--muted-foreground))'
        },
        onClick: () => onResolve(a.id),
        icon: /*#__PURE__*/React.createElement(Icon, {
          name: "X",
          size: 16
        })
      }));
    }))));
  }
  function AdminDashboard({
    onLogout,
    role = 'ADMINISTRATOR'
  }) {
    const [tab, setTab] = React.useState('dashboard');
    const [alerts, setAlerts] = React.useState(INIT_ALERTS);
    const [toast, showToast] = useKitToast();
    const kpis = KPIS.map(([l, v, i, t, to]) => l === 'Alerty' ? [l, String(alerts.length), i, alerts.length ? 'red' : 'default', to] : [l, v, i, t, to]);
    const label = ADMIN_TABS.find(t => t.value === tab).label;
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: role,
      userName: "Marta Wi\u015Bniewska",
      onLogout: onLogout
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: "Panel Zarz\u0105dzania",
      description: "Pe\u0142ny nadz\xF3r nad mro\u017Ani\u0105, zam\xF3wieniami B2B/POS, logistyk\u0105, magazynem suchym, u\u017Cytkownikami i operacjami magazynowymi. Kliknij kafelki KPI lub zak\u0142adki, aby przej\u015B\u0107 do szczeg\xF3\u0142\xF3w."
    }), /*#__PURE__*/React.createElement(Tabs, {
      value: tab,
      onValueChange: setTab,
      tabs: ADMIN_TABS
    }, t => t === 'dashboard' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: 16
      }
    }, kpis.map(([l, v, i, tone, to]) => /*#__PURE__*/React.createElement(KPICard, {
      key: l,
      icon: i,
      label: l,
      value: v,
      tone: tone,
      onClick: () => setTab(to)
    }))), /*#__PURE__*/React.createElement(AlertsList, {
      alerts: alerts,
      onResolve: id => {
        setAlerts(a => a.filter(x => x.id !== id));
        showToast({
          title: 'Alert usunięty'
        });
      }
    })) : /*#__PURE__*/React.createElement(NotRecreated, {
      name: label
    }))), toast);
  }
  window.AdminDashboard = AdminDashboard;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Admin.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/AdminV2.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    AppHeader,
    PageHero,
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Badge,
    Button,
    Icon,
    Progress,
    Toast
  } = window.LodowatoDesignSystem_3fea07;
  const NAV = [{
    group: 'Operacje',
    items: [['dashboard', 'Pulpit', 'LayoutDashboard'], ['b2b_orders', 'Zamówienia B2B', 'ShoppingCart', 5], ['pos_orders', 'Zamówienia POS', 'ClipboardList', 4], ['routes', 'Trasy', 'Route'], ['freezer', 'Mroźnia', 'Snowflake']]
  }, {
    group: 'Stany',
    items: [['pos_overview', 'Stan POS', 'Eye'], ['matrix', 'Stan globalny', 'Grid3X3'], ['dry_storage_admin', 'Magazyn suchy', 'Warehouse', 1]]
  }, {
    group: 'Katalog',
    items: [['products', 'Produkty', 'Package'], ['locations', 'Lokalizacje', 'MapPin'], ['allocations', 'Alokacje', 'BarChart3']]
  }, {
    group: 'Kontrola',
    items: [['ledger', 'Dziennik', 'BookOpen'], ['adjustment', 'Korekty', 'Wrench'], ['safety', 'Bezpieczeństwo', 'Shield'], ['cleanup', 'Porządkowanie', 'Sparkles']]
  }, {
    group: 'System',
    items: [['users', 'Użytkownicy', 'Users'], ['pos_config', 'Konfig. POS', 'Settings']]
  }];
  const ALL = NAV.flatMap(g => g.items.map(([v, l, i, n]) => ({
    v,
    l,
    i,
    n,
    g: g.group
  })));
  const cap = {
    fontSize: 10,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '.05em',
    color: 'hsl(var(--muted-foreground))'
  };
  const num = s => ({
    fontWeight: 900,
    fontVariantNumeric: 'tabular-nums',
    fontSize: s
  });

  /* ---------- navigation ---------- */
  function NavItem({
    it,
    active,
    onClick
  }) {
    const on = active === it.v;
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => onClick(it.v),
      style: {
        all: 'unset',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        height: 40,
        padding: '0 12px',
        borderRadius: 10,
        cursor: 'pointer',
        fontSize: 14,
        fontWeight: on ? 700 : 500,
        fontFamily: 'var(--font-sans)',
        background: on ? '#000' : 'transparent',
        color: on ? '#fff' : '#000',
        transition: 'background 150ms'
      },
      onMouseEnter: e => {
        if (!on) e.currentTarget.style.background = 'hsl(var(--brand-peach) / .35)';
      },
      onMouseLeave: e => {
        if (!on) e.currentTarget.style.background = 'transparent';
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: it.i,
      size: 16,
      strokeWidth: on ? 2.5 : 2
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        minWidth: 0,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, it.l), it.n ? /*#__PURE__*/React.createElement("span", {
      style: {
        minWidth: 20,
        height: 20,
        padding: '0 6px',
        borderRadius: 9999,
        fontSize: 11,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: on ? 'hsl(var(--brand-peach))' : 'var(--status-amber-100)',
        color: on ? '#000' : 'var(--status-amber-800)'
      }
    }, it.n) : null);
  }
  function Sidebar({
    active,
    onNav
  }) {
    return /*#__PURE__*/React.createElement("nav", {
      style: {
        position: 'sticky',
        top: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        padding: 12,
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        background: '#fff'
      }
    }, NAV.map(g => /*#__PURE__*/React.createElement("div", {
      key: g.group,
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        ...cap,
        padding: '0 12px 6px'
      }
    }, g.group), g.items.map(([v, l, i, n]) => /*#__PURE__*/React.createElement(NavItem, {
      key: v,
      it: {
        v,
        l,
        i,
        n
      },
      active: active,
      onClick: onNav
    })))));
  }
  function GroupTabs({
    active,
    onNav
  }) {
    const cur = ALL.find(x => x.v === active).g;
    const items = NAV.find(g => g.group === cur).items;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(SegBar, {
      value: cur,
      onChange: g => onNav(NAV.find(x => x.group === g).items[0][0]),
      items: NAV.map(g => ({
        value: g.group,
        label: g.group,
        icon: g.items[0][2]
      }))
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4,
        flexWrap: 'wrap'
      }
    }, items.map(([v, l, i, n]) => /*#__PURE__*/React.createElement("div", {
      key: v,
      style: {
        width: 'auto'
      }
    }, /*#__PURE__*/React.createElement(NavItem, {
      it: {
        v,
        l,
        i,
        n
      },
      active: active,
      onClick: onNav
    })))));
  }

  /* ---------- admin blocks ---------- */
  const ATTENTION = [{
    id: 'a1',
    tone: 'amber',
    icon: 'ShoppingCart',
    title: '5 zamówień B2B czeka na akceptację',
    sub: 'Najstarsze: Lodziarnia Molo, złożone wczoraj o 18:40',
    action: 'Przejrzyj',
    to: 'b2b_orders'
  }, {
    id: 'a2',
    tone: 'red',
    icon: 'AlertCircle',
    title: 'Niski stan: Pistacja — POS Rynek Sopot',
    sub: '1 kuweta w witrynie, 0 w szafie',
    action: 'Zleć dostawę',
    to: 'pos_orders'
  }, {
    id: 'a3',
    tone: 'red',
    icon: 'Warehouse',
    title: 'Brak w magazynie suchym: rożki waflowe',
    sub: 'Zgłosił POS Plac Kaszubski',
    action: 'Zobacz',
    to: 'dry_storage_admin'
  }, {
    id: 'a4',
    tone: 'blue',
    icon: 'Clock',
    title: '2 partie dojrzewają (<18h)',
    sub: 'Pistacja, Tiramisu — dostępne do wydania od 01:40',
    action: null
  }];
  const TONE = {
    amber: ['var(--status-amber-100)', 'var(--status-amber-700)'],
    red: ['hsl(var(--brand-red) / .1)', 'hsl(var(--brand-red))'],
    blue: ['var(--status-blue-100)', 'var(--status-blue-700)']
  };
  function AttentionCard({
    items,
    onAct,
    onDone
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      style: {
        border: '2px solid #000'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '20px 24px 8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("h3", {
      className: "ldw-card__title"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "ListTodo",
      size: 20
    }), "Wymaga uwagi"), /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: '#000',
        color: '#fff'
      }
    }, items.length)), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '4px 12px 12px'
      }
    }, items.length === 0 && /*#__PURE__*/React.createElement("p", {
      style: {
        padding: '24px 12px',
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14
      }
    }, "Wszystko za\u0142atwione. Nic nie czeka na decyzj\u0119."), items.map((a, i) => {
      const [bg, fg] = TONE[a.tone];
      return /*#__PURE__*/React.createElement("div", {
        key: a.id,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          borderTop: i ? '1px solid hsl(var(--border))' : 'none'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          width: 40,
          height: 40,
          borderRadius: 12,
          background: bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: a.icon,
        size: 20,
        color: fg
      })), /*#__PURE__*/React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 700,
          fontSize: 14
        }
      }, a.title), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))'
        }
      }, a.sub)), a.action && /*#__PURE__*/React.createElement(Button, {
        size: "sm",
        variant: "outline",
        onClick: () => onAct(a)
      }, a.action), /*#__PURE__*/React.createElement(Button, {
        size: "icon",
        variant: "ghost",
        style: {
          width: 32,
          height: 32,
          color: 'hsl(var(--muted-foreground))'
        },
        title: "Oznacz jako za\u0142atwione",
        onClick: () => onDone(a.id),
        icon: /*#__PURE__*/React.createElement(Icon, {
          name: "Check",
          size: 16
        })
      }));
    })));
  }
  const PIPE = [['submitted', 'Złożone', 5, 'var(--status-amber)'], ['accepted', 'Przyjęte', 3, 'var(--status-blue)'], ['ready_for_dispatch', 'Spakowane', 1, 'var(--status-indigo)'], ['in_route', 'W dostawie', 2, 'var(--status-violet)'], ['delivered', 'Dostarczone dziś', 4, 'var(--status-emerald)']];
  function Pipeline({
    onNav
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "ShoppingCart"
    }, "Zam\xF3wienia B2B \u2014 przep\u0142yw")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
        gap: 8
      }
    }, PIPE.map(([k, l, n, c], i) => /*#__PURE__*/React.createElement("button", {
      key: k,
      type: "button",
      onClick: () => onNav('b2b_orders'),
      style: {
        all: 'unset',
        boxSizing: 'border-box',
        cursor: 'pointer',
        padding: 12,
        borderRadius: 12,
        border: '1px solid hsl(var(--brand-black) / .1)',
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        height: 6,
        borderRadius: 9999,
        background: c
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: cap
    }, l), /*#__PURE__*/React.createElement("span", {
      style: num(28)
    }, n))))));
  }
  const FREEZER_LOW = [['Pistacja', '#D1FAE5', 9], ['Dyniowe', '#FDE68A', 5], ['Tiramisu', '#C4B5FD', 7], ['Słony karmel', '#FCD34D', 12]];
  function FreezerCard({
    onNav
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "Snowflake"
    }, "Mro\u017Ania"), /*#__PURE__*/React.createElement(Button, {
      variant: "link",
      size: "sm",
      onClick: () => onNav('freezer')
    }, "Szczeg\xF3\u0142y"))), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(SummaryBox, {
      label: "Pe\u0142ne",
      value: 142
    }), /*#__PURE__*/React.createElement(SummaryBox, {
      label: "Resztki",
      value: 18
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: cap
    }, "Zaj\u0119to\u015B\u0107"), /*#__PURE__*/React.createElement("span", {
      style: num(14)
    }, "160 / 220")), /*#__PURE__*/React.createElement(Progress, {
      value: 73,
      height: 8
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: cap
    }, "Najni\u017Csze stany"), FREEZER_LOW.sort((a, b) => a[2] - b[2]).map(([n, c, q]) => /*#__PURE__*/React.createElement("div", {
      key: n,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 14,
        height: 14,
        borderRadius: 9999,
        background: c,
        border: '1px solid hsl(var(--border))',
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontWeight: 500
      }
    }, n), /*#__PURE__*/React.createElement("span", {
      style: {
        ...num(14),
        color: q <= 6 ? 'hsl(var(--brand-red))' : '#000'
      }
    }, q, " szt")))))));
  }
  function SummaryBox({
    label,
    value,
    unit = 'szt',
    hl
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '1px solid hsl(var(--brand-black) / ' + (hl ? '.4' : '.1') + ')',
        background: hl ? 'hsl(var(--brand-peach) / .3)' : '#fff',
        padding: 10
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: cap
    }, label), /*#__PURE__*/React.createElement("p", {
      style: num(20)
    }, value, " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))'
      }
    }, unit)));
  }
  const POS_NET = [['POS Rynek Sopot', 17, 28, 2, '07:55'], ['POS Plac Kaszubski', 21, 24, 0, '08:10'], ['POS Molo', 9, 20, 1, 'wczoraj'], ['POS Park Oliwski', 14, 20, 0, '07:30']];
  function PosNetwork({
    onNav
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "Store"
    }, "Sie\u0107 POS"), /*#__PURE__*/React.createElement(Button, {
      variant: "link",
      size: "sm",
      onClick: () => onNav('pos_overview')
    }, "Szczeg\xF3\u0142y"))), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column'
      }
    }, POS_NET.map(([n, o, c, low, inv], i) => {
      const pct = Math.round(o / c * 100);
      return /*#__PURE__*/React.createElement("div", {
        key: n,
        style: {
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) auto',
          gap: 16,
          alignItems: 'center',
          padding: '12px 0',
          borderTop: i ? '1px solid hsl(var(--border))' : 'none'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 700,
          fontSize: 14,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }
      }, n), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 12,
          color: inv === 'wczoraj' ? 'hsl(var(--brand-red))' : 'hsl(var(--muted-foreground))'
        }
      }, "Inwentaryzacja: ", inv)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 4
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: cap
      }, pct, "%"), /*#__PURE__*/React.createElement("span", {
        style: num(12)
      }, o, "/", c)), /*#__PURE__*/React.createElement(Progress, {
        value: pct,
        height: 6
      })), low ? /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: 'hsl(var(--brand-red))',
          color: '#fff'
        }
      }, low, " niski stan") : /*#__PURE__*/React.createElement(Badge, {
        variant: "outline"
      }, "OK"));
    }))));
  }

  /* ---------- prezes blocks ---------- */
  const BIG = [['Wartość magazynu', '24 860', 'PLN', '+4%', true], ['Sprzedaż B2B (tydzień)', '18 420', 'zł', '+12%', true], ['Produkcja (tydzień)', '96', 'kuwet', '−3%', false], ['Straty (miesiąc)', '7', 'kuwet', '−2', true]];
  function BigNumbers() {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16
      }
    }, BIG.map(([l, v, u, d, good]) => /*#__PURE__*/React.createElement(Card, {
      key: l,
      variant: "strong"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: cap
    }, l), /*#__PURE__*/React.createElement("span", {
      style: num(32)
    }, v, " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))'
      }
    }, u)), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        color: good ? '#059669' : 'hsl(var(--brand-red))'
      }
    }, d, " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 500,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "vs poprzedni okres"))))));
  }
  const DAYS = [['pn', 14], ['wt', 18], ['śr', 11], ['cz', 16], ['pt', 21], ['so', 9], ['nd', 7]];
  function ProductionChart() {
    const max = Math.max(...DAYS.map(d => d[1]));
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "IceCream"
    }, "Produkcja \u2014 7 dni")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 10,
        alignItems: 'end',
        height: 180
      }
    }, DAYS.map(([d, v], i) => {
      const today = i === 5;
      return /*#__PURE__*/React.createElement("div", {
        key: d,
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          height: '100%',
          justifyContent: 'flex-end'
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: num(12)
      }, v), /*#__PURE__*/React.createElement("div", {
        style: {
          width: '100%',
          height: v / max * 120 + 'px',
          borderRadius: '8px 8px 2px 2px',
          background: today ? '#000' : 'hsl(var(--brand-peach))'
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          ...cap,
          color: today ? '#000' : cap.color
        }
      }, d));
    }))));
  }
  const TOP = [['Śmietanka', '#FEF3C7', 38], ['Pistacja', '#D1FAE5', 26], ['Truskawka', '#FECACA', 22], ['Czekolada', '#92400E', 19], ['Mango sorbet', '#6EE7B7', 12]];
  function TopFlavors() {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "TrendingUp"
    }, "Top smaki B2B \u2014 miesi\u0105c")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, TOP.map(([n, c, q]) => /*#__PURE__*/React.createElement("div", {
      key: n,
      style: {
        display: 'grid',
        gridTemplateColumns: '120px 1fr 56px',
        gap: 12,
        alignItems: 'center',
        fontSize: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 500,
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 12,
        height: 12,
        borderRadius: 9999,
        background: c,
        border: '1px solid hsl(var(--border))'
      }
    }), n), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 10,
        borderRadius: 9999,
        background: 'hsl(var(--muted))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: q / 38 * 100 + '%',
        height: '100%',
        background: c === '#FEF3C7' ? 'hsl(var(--brand-peach))' : c
      }
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        ...num(14),
        textAlign: 'right'
      }
    }, q, " kuw"))))));
  }

  /* ---------- page ---------- */
  function Placeholder({
    label
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        borderStyle: 'dashed'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '64px 24px',
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14
      }
    }, "Widok ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000'
      }
    }, label), " \u2014 tre\u015B\u0107 bez zmian wzgl\u0119dem v1. Propozycja v2 dotyczy nawigacji i Pulpitu."));
  }
  function AdminV2({
    role,
    nav
  }) {
    const [active, setActive] = React.useState('dashboard');
    const [att, setAtt] = React.useState(ATTENTION);
    const [toast, setToast] = React.useState(null);
    React.useEffect(() => {
      if (!toast) return;
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }, [toast]);
    const prezes = role === 'Prezes';
    const cur = ALL.find(x => x.v === active);
    const done = id => {
      setAtt(a => a.filter(x => x.id !== id));
      setToast({
        title: 'Oznaczono jako załatwione'
      });
    };
    const onAct = a => setActive(a.to);
    const dashboard = prezes ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: "Przegl\u0105d firmy",
      description: "sobota, 5 grudnia \xB7 Tydzie\u0144 49 \u2014 warto\u015B\u0107 magazynu, sprzeda\u017C, produkcja i straty w jednym miejscu."
    }), /*#__PURE__*/React.createElement(BigNumbers, null), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(ProductionChart, null), /*#__PURE__*/React.createElement(TopFlavors, null)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(AttentionCard, {
      items: att.filter(a => a.tone === 'red'),
      onAct: onAct,
      onDone: done
    }), /*#__PURE__*/React.createElement(PosNetwork, {
      onNav: setActive
    }))) : /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: "Pulpit",
      description: 'sobota, 5 grudnia · ' + (att.length === 0 ? 'brak spraw do decyzji' : att.length === 1 ? '1 sprawa wymaga decyzji' : att.length < 5 ? att.length + ' sprawy wymagają decyzji' : att.length + ' spraw wymaga decyzji')
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      icon: "Wrench",
      style: {
        background: 'rgb(255 255 255 / .8)'
      },
      onClick: () => setActive('adjustment')
    }, "Korekta"), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      icon: "Plus",
      onClick: () => setActive('products')
    }, "Dodaj smak")), /*#__PURE__*/React.createElement(AttentionCard, {
      items: att,
      onAct: onAct,
      onDone: done
    }), /*#__PURE__*/React.createElement(Pipeline, {
      onNav: setActive
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(FreezerCard, {
      onNav: setActive
    }), /*#__PURE__*/React.createElement(PosNetwork, {
      onNav: setActive
    })));
    const content = active === 'dashboard' ? dashboard : /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: cur.l,
      description: cur.g
    }), /*#__PURE__*/React.createElement(Placeholder, {
      label: cur.l
    }));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        minHeight: '100vh',
        background: 'hsl(var(--content))'
      }
    }, /*#__PURE__*/React.createElement(AppHeader, {
      role: prezes ? 'PREZES' : 'ADMINISTRATOR',
      userName: prezes ? 'Adam Nowicki' : 'Marta Wiśniewska'
    }), /*#__PURE__*/React.createElement("main", {
      style: {
        maxWidth: 1400,
        margin: '0 auto',
        padding: '32px 16px'
      }
    }, nav === 'sidebar' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '232px minmax(0, 1fr)',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(Sidebar, {
      active: active,
      onNav: setActive
    }), /*#__PURE__*/React.createElement("div", null, content)) : /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(GroupTabs, {
      active: active,
      onNav: setActive
    }), content)), toast && /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'fixed',
        right: 16,
        bottom: 16,
        zIndex: 100,
        width: 'min(420px, calc(100% - 32px))'
      }
    }, /*#__PURE__*/React.createElement(Toast, _extends({}, toast, {
      onClose: () => setToast(null)
    }))));
  }
  window.AdminV2 = AdminV2;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/AdminV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/B2B.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Tabs,
    Input,
    Button,
    Card,
    Badge,
    Popover,
    Tooltip,
    Sheet,
    StatusBadge,
    Icon
  } = window.LodowatoDesignSystem_3fea07;
  const PRODUCTS = [{
    id: 'a',
    name: 'Śmietanka',
    category: 'Klasyczne',
    color: '#FEF3C7',
    price: 95,
    avail: 14
  }, {
    id: 'b',
    name: 'Pistacja sycylijska',
    category: 'Orzechowe',
    color: '#D1FAE5',
    price: 140,
    avail: 6,
    ripening: true
  }, {
    id: 'c',
    name: 'Truskawka',
    category: 'Owocowe',
    color: '#FECACA',
    price: 98,
    avail: 9
  }, {
    id: 'd',
    name: 'Czekolada belgijska',
    category: 'Czekoladowe',
    color: '#92400E',
    price: 110,
    avail: 0
  }, {
    id: 'e',
    name: 'Mango sorbet',
    category: 'Sorbety',
    color: '#6EE7B7',
    price: 92,
    avail: 11
  }, {
    id: 'f',
    name: 'Słony karmel',
    category: 'Premium',
    color: '#C4B5FD',
    price: 125,
    avail: 4
  }, {
    id: 'g',
    name: 'Dyniowe',
    category: 'Sezonowe',
    color: '#FDE68A',
    price: 105,
    avail: 3
  }, {
    id: 'h',
    name: 'Wanilia Bourbon',
    category: 'Klasyczne',
    color: '#FEF3C7',
    price: 99,
    avail: 12
  }];
  function QtyPicker({
    product,
    onConfirm
  }) {
    const [q, setQ] = React.useState(1);
    const round = {
      width: 48,
      height: 48,
      borderRadius: 9999
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        textAlign: 'center',
        fontSize: 16
      }
    }, "Wybierz ilo\u015B\u0107"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: round,
      disabled: q <= 1,
      onClick: () => setQ(q - 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Minus",
        size: 20
      })
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 30,
        fontWeight: 900,
        width: 48,
        textAlign: 'center'
      }
    }, q), /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: round,
      disabled: q >= product.avail,
      onClick: () => setQ(q + 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Plus",
        size: 20
      })
    })), /*#__PURE__*/React.createElement("p", {
      style: {
        textAlign: 'center',
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Dost\u0119pne: ", product.avail, " kuwet"), /*#__PURE__*/React.createElement("p", {
      style: {
        textAlign: 'center',
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Suma: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000'
      }
    }, q * product.price, " z\u0142")), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      block: true,
      onClick: () => onConfirm(q)
    }, "Potwierd\u017A"));
  }
  function ProductCard({
    p,
    onAdd
  }) {
    const out = p.avail <= 0;
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        overflow: 'hidden',
        opacity: out ? .6 : 1
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: 128,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: p.color
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 80,
        height: 80,
        background: 'rgb(255 255 255 / .3)',
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 36
      }
    }, "\uD83C\uDF66")), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16
      }
    }, /*#__PURE__*/React.createElement("h3", {
      style: {
        fontWeight: 700,
        fontSize: 18,
        letterSpacing: 0,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, p.name), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 4
      }
    }, /*#__PURE__*/React.createElement(Badge, {
      variant: "secondary"
    }, p.category), out ? /*#__PURE__*/React.createElement(Badge, {
      variant: "destructive"
    }, "Brak") : /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-emerald)',
        color: '#fff'
      }
    }, p.avail, " szt"), p.ripening && !out && /*#__PURE__*/React.createElement(Tooltip, {
      content: /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 12
        }
      }, "Cz\u0119\u015B\u0107 partii jest \u015Bwie\u017Ca (<18h od produkcji). Mo\u017Cesz zam\xF3wi\u0107 \u2014 dostawa wymaga \u015Bwiadomej akceptacji.")
    }, /*#__PURE__*/React.createElement(Badge, {
      icon: "Clock",
      style: {
        background: 'var(--status-amber-100)',
        color: 'var(--status-amber-800)',
        borderColor: 'var(--status-amber-300)',
        fontSize: 10
      }
    }, "DOJRZEWA"))), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 20,
        fontWeight: 900,
        marginTop: 8
      }
    }, p.price, " z\u0142 ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 400,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "/ kuweta")), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12
      }
    }, out ? /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "sm",
      block: true,
      disabled: true,
      icon: "ShoppingCart"
    }, "Dodaj do zam\xF3wienia") : /*#__PURE__*/React.createElement(Popover, {
      width: 256,
      trigger: /*#__PURE__*/React.createElement(Button, {
        variant: "brand",
        size: "sm",
        block: true,
        icon: "ShoppingCart"
      }, "Dodaj do zam\xF3wienia")
    }, close => /*#__PURE__*/React.createElement(QtyPicker, {
      product: p,
      onConfirm: q => {
        onAdd(p, q);
        close();
      }
    })))));
  }
  function Catalog({
    onAdd
  }) {
    const [q, setQ] = React.useState('');
    const [cat, setCat] = React.useState(null);
    const cats = [...new Set(PRODUCTS.map(p => p.category))].sort();
    const list = PRODUCTS.filter(p => (!cat || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(Input, {
      icon: "Search",
      placeholder: "Szukaj smaku...",
      value: q,
      onChange: e => setQ(e.target.value)
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Button, {
      size: "sm",
      variant: cat === null ? 'default' : 'outline',
      style: {
        fontSize: 12
      },
      onClick: () => setCat(null)
    }, "Wszystkie"), cats.map(c => /*#__PURE__*/React.createElement(Button, {
      key: c,
      size: "sm",
      variant: cat === c ? 'default' : 'outline',
      style: {
        fontSize: 12
      },
      onClick: () => setCat(c)
    }, c))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 16
      }
    }, list.map(p => /*#__PURE__*/React.createElement(ProductCard, {
      key: p.id,
      p: p,
      onAdd: onAdd
    }))), list.length === 0 && /*#__PURE__*/React.createElement("p", {
      style: {
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        padding: '32px 0'
      }
    }, "Nie znaleziono smak\xF3w"));
  }
  function Orders({
    extra
  }) {
    const rows = [...extra, {
      id: 'A3F1',
      date: '03.12.2026',
      status: 'in_route',
      total: 760
    }, {
      id: '9C2E',
      date: '28.11.2026',
      status: 'delivered',
      total: 1240
    }, {
      id: '71BD',
      date: '21.11.2026',
      status: 'partial',
      total: 480
    }];
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, rows.map(o => /*#__PURE__*/React.createElement(Card, {
      key: o.id,
      variant: "strong"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 900,
        fontSize: 16
      }
    }, "#", o.id), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, o.date)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(StatusBadge, {
      status: o.status,
      showIcon: true
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        fontSize: 18
      }
    }, o.total, " z\u0142"))))));
  }
  function B2BDashboard({
    onLogout
  }) {
    const [tab, setTab] = React.useState('catalog');
    const [cart, setCart] = React.useState([]);
    const [open, setOpen] = React.useState(false);
    const [placed, setPlaced] = React.useState([]);
    const add = (p, q) => setCart(c => {
      const ex = c.find(x => x.id === p.id);
      return ex ? c.map(x => x.id === p.id ? {
        ...x,
        q: x.q + q
      } : x) : [...c, {
        id: p.id,
        name: p.name,
        price: p.price,
        q
      }];
    });
    const count = cart.reduce((s, i) => s + i.q, 0);
    const total = cart.reduce((s, i) => s + i.q * i.price, 0);
    const place = () => {
      setPlaced(p => [{
        id: Math.random().toString(16).slice(2, 6).toUpperCase(),
        date: '05.12.2026',
        status: 'submitted',
        total
      }, ...p]);
      setCart([]);
      setOpen(false);
      setTab('orders');
    };
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: "KLIENT B2B",
      userName: "Lodziarnia Molo",
      onLogout: onLogout
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: "Panel B2B",
      description: "Przegl\u0105daj katalog dost\u0119pnych smak\xF3w, sk\u0142adaj zam\xF3wienia hurtowe i \u015Bled\u017A status dostaw."
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      icon: "ShoppingCart",
      onClick: () => setOpen(true)
    }, "Koszyk", count > 0 ? ' (' + count + ')' : '')), /*#__PURE__*/React.createElement(Tabs, {
      fullWidth: true,
      value: tab,
      onValueChange: setTab,
      tabs: [{
        value: 'catalog',
        label: 'Katalog',
        icon: 'ShoppingBag'
      }, {
        value: 'orders',
        label: 'Zamówienia',
        icon: 'ClipboardList'
      }]
    }, t => t === 'catalog' ? /*#__PURE__*/React.createElement(Catalog, {
      onAdd: add
    }) : /*#__PURE__*/React.createElement(Orders, {
      extra: placed
    }))), /*#__PURE__*/React.createElement(Sheet, {
      open: open,
      onOpenChange: setOpen,
      title: "Koszyk",
      description: count ? count + ' kuwet' : 'Koszyk jest pusty',
      footer: /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          fontWeight: 900,
          fontSize: 18
        }
      }, /*#__PURE__*/React.createElement("span", null, "Suma"), /*#__PURE__*/React.createElement("span", null, total, " z\u0142")), /*#__PURE__*/React.createElement(Button, {
        variant: "brand",
        size: "lg",
        block: true,
        disabled: !count,
        onClick: place
      }, "Z\u0142\xF3\u017C zam\xF3wienie"))
    }, cart.map(i => /*#__PURE__*/React.createElement("div", {
      key: i.id,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 14,
        borderBottom: '1px solid hsl(var(--border))',
        paddingBottom: 8
      }
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, i.name), " \xD7 ", i.q), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700
      }
    }, i.q * i.price, " z\u0142")))));
  }
  window.B2BDashboard = B2BDashboard;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/B2B.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/B2BV2.jsx
try { (() => {
(() => {
  const {
    Button,
    Icon,
    Badge,
    Input,
    Textarea,
    StatusBadge
  } = window.LodowatoDesignSystem_3fea07;
  const PRODUCTS = [{
    id: 'a',
    name: 'Śmietanka',
    cat: 'Klasyczne',
    color: '#FEF3C7',
    price: 95,
    avail: 14
  }, {
    id: 'b',
    name: 'Pistacja sycylijska',
    cat: 'Orzechowe',
    color: '#D1FAE5',
    price: 140,
    avail: 6,
    ripening: true
  }, {
    id: 'c',
    name: 'Truskawka',
    cat: 'Owocowe',
    color: '#FECACA',
    price: 98,
    avail: 9
  }, {
    id: 'd',
    name: 'Czekolada belgijska',
    cat: 'Czekoladowe',
    color: '#92400E',
    price: 110,
    avail: 0
  }, {
    id: 'e',
    name: 'Mango sorbet',
    cat: 'Sorbety',
    color: '#6EE7B7',
    price: 92,
    avail: 11
  }, {
    id: 'f',
    name: 'Słony karmel',
    cat: 'Premium',
    color: '#C4B5FD',
    price: 125,
    avail: 4
  }, {
    id: 'g',
    name: 'Dyniowe',
    cat: 'Sezonowe',
    color: '#FDE68A',
    price: 105,
    avail: 3
  }, {
    id: 'h',
    name: 'Wanilia Bourbon',
    cat: 'Klasyczne',
    color: '#FEF3C7',
    price: 99,
    avail: 12
  }];
  const LAST = {
    id: '9C2E',
    items: {
      a: 4,
      c: 2
    }
  };
  const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5', '#6EE7B7', '#C4B5FD'];
  const FLOW = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route', 'delivered'];
  const FLOW_L = ['Złożone', 'Przyjęte', 'Spakowane', 'W drodze', 'Dostarczone'];
  const DAYS = [['pon', '7 gru'], ['wt', '8 gru'], ['śr', '9 gru'], ['czw', '10 gru'], ['pt', '11 gru']];
  const box = {
    background: '#fff',
    borderRadius: 16,
    border: '2px solid hsl(var(--border))'
  };
  const zl = n => n.toLocaleString('pl-PL') + ' zł';
  function Swatch({
    p,
    size
  }) {
    const light = LIGHT.includes(p.color);
    return /*#__PURE__*/React.createElement("span", {
      style: {
        width: size,
        height: size,
        borderRadius: 14,
        background: p.color,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: size * 0.45,
      color: light ? '#000' : '#fff'
    }));
  }
  function QtyControl({
    p,
    q,
    set
  }) {
    if (p.avail <= 0) return /*#__PURE__*/React.createElement(Badge, {
      variant: "destructive"
    }, "Brak");
    if (!q) return /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      style: {
        height: 48,
        padding: '0 16px'
      },
      icon: "Plus",
      onClick: () => set(1)
    }, "Dodaj");
    return /*#__PURE__*/React.createElement(BigStepper, {
      value: q,
      min: 0,
      max: p.avail,
      size: 48,
      onChange: set
    });
  }
  function ProductRow({
    p,
    q,
    set
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        borderColor: q ? '#000' : 'hsl(var(--border))',
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        minWidth: 0,
        opacity: p.avail ? 1 : .55
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(Swatch, {
      p: p,
      size: 56
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 16,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, p.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 13,
        color: 'hsl(var(--muted-foreground))'
      }
    }, /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000',
        fontWeight: 900
      }
    }, p.price, " z\u0142"), " / kuweta"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4,
        marginTop: 4,
        flexWrap: 'wrap'
      }
    }, p.avail > 0 && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: p.avail <= 4 ? 'var(--status-amber-700)' : '#059669'
      }
    }, p.avail <= 4 ? 'Zostało ' + p.avail : 'Dostępne ' + p.avail), p.ripening && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: 'var(--status-amber-700)',
        display: 'flex',
        alignItems: 'center',
        gap: 2
      }
    }, "\xB7 ", /*#__PURE__*/React.createElement(Icon, {
      name: "Clock",
      size: 11
    }), "dojrzewa"))), p.avail <= 0 ? /*#__PURE__*/React.createElement(Badge, {
      variant: "destructive"
    }, "Brak") : !q && /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "icon",
      style: {
        width: 48,
        height: 48,
        flexShrink: 0,
        borderRadius: 14
      },
      "aria-label": "Dodaj",
      onClick: () => set(1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Plus",
        size: 24
      })
    })), q > 0 && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingTop: 12,
        borderTop: '1px solid hsl(var(--border))'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Razem ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000',
        fontWeight: 900
      }
    }, zl(q * p.price))), /*#__PURE__*/React.createElement(BigStepper, {
      value: q,
      min: 0,
      max: p.avail,
      size: 48,
      onChange: set
    })));
  }
  function ProductCard({
    p,
    q,
    set
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        borderColor: q ? '#000' : 'hsl(var(--border))',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        opacity: p.avail ? 1 : .55
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: 96,
        background: p.color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 40,
      color: LIGHT.includes(p.color) ? '#000' : '#fff'
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 16
      }
    }, p.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 13,
        color: 'hsl(var(--muted-foreground))'
      }
    }, /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000',
        fontWeight: 900,
        fontSize: 18
      }
    }, p.price, " z\u0142"), " / kuweta \xB7 ", p.avail ? 'dostępne ' + p.avail : 'brak')), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 'auto',
        display: 'flex',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(QtyControl, {
      p: p,
      q: q,
      set: set
    }))));
  }
  function Catalog({
    tablet,
    cart,
    setQ,
    reorder
  }) {
    const [q, setQuery] = React.useState('');
    const [cat, setCat] = React.useState(null);
    const cats = [...new Set(PRODUCTS.map(p => p.cat))];
    const list = PRODUCTS.filter(p => (!cat || p.cat === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
    const chip = (v, l) => /*#__PURE__*/React.createElement("button", {
      key: l,
      type: "button",
      onClick: () => setCat(v),
      style: {
        all: 'unset',
        cursor: 'pointer',
        flexShrink: 0,
        height: 44,
        padding: '0 16px',
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        fontSize: 14,
        fontWeight: 700,
        background: cat === v ? '#000' : '#fff',
        color: cat === v ? '#fff' : '#000',
        border: '2px solid ' + (cat === v ? '#000' : 'hsl(var(--border))')
      }
    }, l);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: reorder,
      style: {
        all: 'unset',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 16,
        background: 'hsl(var(--brand-peach))'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 44,
        height: 44,
        borderRadius: 12,
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "RotateCw",
      size: 22,
      color: "#fff"
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'block',
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 14
      }
    }, "Zam\xF3w ponownie"), /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'block',
        fontSize: 13,
        color: 'hsl(var(--brand-black) / .7)'
      }
    }, "#", LAST.id, " \xB7 \u015Amietanka \xD74, Truskawka \xD72")), /*#__PURE__*/React.createElement(Icon, {
      name: "Plus",
      size: 22
    })), /*#__PURE__*/React.createElement(Input, {
      size: "lg",
      icon: "Search",
      placeholder: "Szukaj smaku...",
      value: q,
      onChange: e => setQuery(e.target.value)
    }), /*#__PURE__*/React.createElement("div", {
      className: "ldw-noscroll",
      style: {
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        scrollbarWidth: 'none',
        margin: tablet ? 0 : '0 -16px',
        padding: tablet ? 0 : '0 16px',
        flexWrap: tablet ? 'wrap' : 'nowrap'
      }
    }, chip(null, 'Wszystkie'), cats.map(c => chip(c, c))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: tablet ? 'repeat(auto-fill, minmax(200px, 1fr))' : 'minmax(0, 1fr)',
        gap: 10
      }
    }, list.map(p => tablet ? /*#__PURE__*/React.createElement(ProductCard, {
      key: p.id,
      p: p,
      q: cart[p.id] || 0,
      set: n => setQ(p.id, n)
    }) : /*#__PURE__*/React.createElement(ProductRow, {
      key: p.id,
      p: p,
      q: cart[p.id] || 0,
      set: n => setQ(p.id, n)
    }))));
  }
  function CartBody({
    cart,
    setQ,
    day,
    setDay,
    onPlace,
    compact
  }) {
    const lines = PRODUCTS.filter(p => cart[p.id]);
    const total = lines.reduce((s, p) => s + p.price * cart[p.id], 0);
    const count = lines.reduce((s, p) => s + cart[p.id], 0);
    if (!lines.length) return /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '40px 8px',
        color: 'hsl(var(--muted-foreground))'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "ShoppingCart",
      size: 36
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        marginTop: 8,
        fontSize: 14
      }
    }, "Koszyk jest pusty. Dodaj smaki z katalogu."));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 10
      }
    }, lines.map(p => /*#__PURE__*/React.createElement("div", {
      key: p.id,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement(Swatch, {
      p: p,
      size: compact ? 40 : 48
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, p.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, zl(p.price * cart[p.id]))), /*#__PURE__*/React.createElement(BigStepper, {
      value: cart[p.id],
      max: p.avail,
      size: 44,
      onChange: n => setQ(p.id, n)
    })))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, "Dzie\u0144 dostawy"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: 6
      }
    }, DAYS.map(([d, dt], i) => /*#__PURE__*/React.createElement("button", {
      key: d,
      type: "button",
      onClick: () => setDay(i),
      style: {
        all: 'unset',
        cursor: 'pointer',
        minHeight: 56,
        borderRadius: 12,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: day === i ? '#000' : '#fff',
        color: day === i ? '#fff' : '#000',
        border: '2px solid ' + (day === i ? '#000' : 'hsl(var(--border))')
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        textTransform: 'uppercase'
      }
    }, d), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 900
      }
    }, dt.split(' ')[0]))))), /*#__PURE__*/React.createElement(Textarea, {
      rows: 2,
      placeholder: "Uwagi do zam\xF3wienia...",
      style: {
        borderRadius: 12,
        resize: 'none'
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, count, " kuwet"), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 24,
        fontWeight: 900
      }
    }, zl(total))), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      style: {
        height: 56,
        fontSize: 16
      },
      onClick: onPlace
    }, "Z\u0142\xF3\u017C zam\xF3wienie"));
  }
  function Orders({
    orders,
    tablet,
    reorder
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: mH(22)
    }, "Zam\xF3wienia"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: tablet ? 'repeat(2, 1fr)' : '1fr',
        gap: 12
      }
    }, orders.map(o => {
      const idx = FLOW.indexOf(o.status);
      return /*#__PURE__*/React.createElement("div", {
        key: o.id,
        style: {
          ...box,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 14
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 8
        }
      }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 900,
          fontSize: 18
        }
      }, "#", o.id), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 13,
          color: 'hsl(var(--muted-foreground))'
        }
      }, "Dostawa ", o.day, " \xB7 ", o.count, " kuwet")), /*#__PURE__*/React.createElement("span", {
        style: {
          fontWeight: 900,
          fontSize: 18
        }
      }, zl(o.total))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center'
        }
      }, FLOW.map((f, i) => /*#__PURE__*/React.createElement(React.Fragment, {
        key: f
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 20,
          height: 20,
          borderRadius: 9999,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: i <= idx ? '#000' : 'hsl(var(--border))'
        }
      }, i <= idx && /*#__PURE__*/React.createElement(Icon, {
        name: "Check",
        size: 12,
        color: "#fff",
        strokeWidth: 3
      })), i < FLOW.length - 1 && /*#__PURE__*/React.createElement("span", {
        style: {
          flex: 1,
          height: 3,
          background: i < idx ? '#000' : 'hsl(var(--border))'
        }
      })))), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 8,
          alignItems: 'center'
        }
      }, /*#__PURE__*/React.createElement(StatusBadge, {
        status: o.status,
        showIcon: true
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))'
        }
      }, FLOW_L[Math.min(idx + 1, 4)] !== FLOW_L[idx] ? 'Dalej: ' + FLOW_L[idx + 1] : ''))), o.status === 'delivered' && /*#__PURE__*/React.createElement(Button, {
        variant: "outline",
        size: "lg",
        block: true,
        style: {
          height: 48
        },
        icon: "RotateCw",
        onClick: reorder
      }, "Zam\xF3w ponownie"));
    })));
  }
  function B2BV2({
    device
  }) {
    const tablet = device === 'tablet';
    const [tab, setTab] = React.useState('catalog');
    const [cart, setCart] = React.useState({
      b: 2
    });
    const [day, setDay] = React.useState(0);
    const [orders, setOrders] = React.useState([{
      id: 'A3F1',
      status: 'in_route',
      day: 'dziś',
      count: 8,
      total: 760
    }, {
      id: '9C2E',
      status: 'delivered',
      day: '28 lis',
      count: 6,
      total: 576
    }]);
    const [toast, setToast] = useMToast();
    const setQ = (id, n) => setCart(c => {
      const x = {
        ...c
      };
      if (n > 0) x[id] = n;else delete x[id];
      return x;
    });
    const count = Object.values(cart).reduce((s, n) => s + n, 0);
    const total = PRODUCTS.reduce((s, p) => s + (cart[p.id] || 0) * p.price, 0);
    const reorder = () => {
      setCart(c => {
        const x = {
          ...c
        };
        Object.entries(LAST.items).forEach(([k, v]) => {
          x[k] = (x[k] || 0) + v;
        });
        return x;
      });
      setToast({
        title: 'Dodano do koszyka',
        description: 'Pozycje z zamówienia #' + LAST.id
      });
      if (!tablet) setTab('catalog');
    };
    const place = () => {
      setOrders(o => [{
        id: Math.random().toString(16).slice(2, 6).toUpperCase(),
        status: 'submitted',
        day: DAYS[day][1],
        count,
        total
      }, ...o]);
      setCart({});
      setTab('orders');
      setToast({
        title: 'Zamówienie złożone',
        description: 'Potwierdzimy je w ciągu godziny.'
      });
    };
    const items = [{
      value: 'catalog',
      label: 'Katalog',
      icon: 'ShoppingBag'
    }, ...(tablet ? [] : [{
      value: 'cart',
      label: 'Koszyk',
      icon: 'ShoppingCart',
      badge: count
    }]), {
      value: 'orders',
      label: 'Zamówienia',
      icon: 'ClipboardList'
    }];
    const cartBar = !tablet && tab === 'catalog' && count > 0 ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setTab('cart'),
      style: {
        all: 'unset',
        boxSizing: 'border-box',
        cursor: 'pointer',
        width: '100%',
        height: 56,
        borderRadius: 14,
        background: '#000',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 16px'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        minWidth: 28,
        height: 28,
        borderRadius: 9999,
        background: 'hsl(var(--brand-peach))',
        color: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 900,
        fontSize: 14
      }
    }, count), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.05em',
        fontSize: 14
      }
    }, "Przejd\u017A do koszyka"), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900
      }
    }, zl(total))) : null;
    const body = tab === 'orders' ? /*#__PURE__*/React.createElement(Orders, {
      orders: orders,
      tablet: tablet,
      reorder: reorder
    }) : tab === 'cart' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: mH(22)
    }, "Koszyk"), /*#__PURE__*/React.createElement(CartBody, {
      cart: cart,
      setQ: setQ,
      day: day,
      setDay: setDay,
      onPlace: place
    })) : tablet ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 340px',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(Catalog, {
      tablet: true,
      cart: cart,
      setQ: setQ,
      reorder: reorder
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        padding: 18,
        position: 'sticky',
        top: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        ...mH(18),
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "ShoppingCart",
      size: 20
    }), "Koszyk"), /*#__PURE__*/React.createElement(CartBody, {
      compact: true,
      cart: cart,
      setQ: setQ,
      day: day,
      setDay: setDay,
      onPlace: place
    }))) : /*#__PURE__*/React.createElement(Catalog, {
      cart: cart,
      setQ: setQ,
      reorder: reorder
    });
    return /*#__PURE__*/React.createElement(MobileApp, {
      device: device,
      place: "Lodziarnia Molo",
      items: items,
      value: tab,
      onChange: setTab,
      bottom: cartBar,
      overlay: /*#__PURE__*/React.createElement(MToast, {
        toast: toast,
        onClose: () => setToast(null)
      })
    }, body);
  }
  window.B2BV2 = B2BV2;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/B2BV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Driver.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Card,
    Badge,
    Button,
    Icon,
    AlertDialog
  } = window.LodowatoDesignSystem_3fea07;
  const POINTS = [{
    id: 'p1',
    name: 'Lodziarnia Molo',
    address: 'ul. Bohaterów Monte Cassino 1, Sopot',
    items: [{
      id: 'f1',
      name: 'Śmietanka',
      color: '#FEF3C7',
      qty: 4
    }, {
      id: 'f2',
      name: 'Pistacja',
      color: '#D1FAE5',
      qty: 2,
      ripening: 9
    }]
  }, {
    id: 'p2',
    name: 'POS Rynek Sopot',
    address: 'Plac Przyjaciół Sopotu 3, Sopot',
    items: [{
      id: 'f3',
      name: 'Truskawka',
      color: '#FECACA',
      qty: 3
    }, {
      id: 'f4',
      name: 'Mango sorbet',
      color: '#6EE7B7',
      qty: 2
    }]
  }, {
    id: 'p3',
    name: 'Kawiarnia Port',
    address: 'ul. Portowa 8, Gdynia',
    items: [{
      id: 'f5',
      name: 'Czekolada',
      color: '#92400E',
      qty: 3
    }]
  }];
  function TruckInventory({
    points
  }) {
    const map = {};
    points.filter(p => p.status !== 'delivered').forEach(p => p.items.forEach(i => {
      map[i.name] = map[i.name] || {
        ...i,
        qty: 0
      };
      map[i.name].qty += i.qty;
    }));
    const list = Object.values(map);
    const total = list.reduce((s, i) => s + i.qty, 0);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: 'hsl(var(--brand-peach))',
        borderRadius: 12,
        padding: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: list.length ? 12 : 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 40,
        height: 40,
        background: '#000',
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Truck",
      size: 20,
      color: "#fff"
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.025em',
        fontSize: 14
      }
    }, "Na pace")), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 24,
        fontWeight: 900
      }
    }, total, " szt")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6
      }
    }, list.map(i => /*#__PURE__*/React.createElement("div", {
      key: i.name,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        borderRadius: 9999,
        padding: '4px 10px',
        fontSize: 12,
        fontWeight: 600,
        background: i.color + '60'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 12,
        height: 12,
        borderRadius: 9999,
        background: i.color
      }
    }), i.name, " \xD7", i.qty))));
  }
  function DeliveryList({
    points,
    onStart
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, points.map((p, i) => {
      const done = p.status === 'delivered';
      return /*#__PURE__*/React.createElement(Card, {
        key: p.id,
        style: {
          border: '2px solid ' + (done ? 'hsl(var(--muted))' : 'hsl(var(--brand-black) / .1)'),
          background: done ? 'hsl(var(--muted) / .5)' : undefined
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          padding: 16,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 16
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          width: 40,
          height: 40,
          borderRadius: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontWeight: 900,
          fontSize: 18,
          background: done ? '#DCFCE7' : 'hsl(var(--brand-peach))',
          color: done ? '#16A34A' : '#000'
        }
      }, done ? /*#__PURE__*/React.createElement(Icon, {
        name: "Check",
        size: 20
      }) : i + 1), /*#__PURE__*/React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("h3", {
        style: {
          fontWeight: 700,
          fontSize: 18,
          letterSpacing: 0,
          color: done ? 'hsl(var(--muted-foreground))' : '#000',
          textDecoration: done ? 'line-through' : 'none'
        }
      }, p.name), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          fontSize: 14,
          color: 'hsl(var(--muted-foreground))',
          marginTop: 4
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "MapPin",
        size: 12
      }), /*#__PURE__*/React.createElement("span", null, p.address)), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
          marginTop: 8
        }
      }, p.items.map(it => /*#__PURE__*/React.createElement(Badge, {
        key: it.id,
        variant: "secondary",
        style: {
          background: it.color + '40'
        }
      }, it.name, " \xD7", it.qty))), done && /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          marginTop: 8,
          fontSize: 14,
          color: '#059669'
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "Clock",
        size: 12
      }), /*#__PURE__*/React.createElement("span", null, "Dostarczono o ", p.deliveredAt))), !done && /*#__PURE__*/React.createElement(Button, {
        variant: "brand",
        size: "lg",
        onClick: () => onStart(p.id)
      }, "Rozpocznij")));
    }));
  }
  function SignaturePad() {
    const ref = React.useRef(null);
    const drawing = React.useRef(false);
    const [has, setHas] = React.useState(false);
    const pos = e => {
      const r = ref.current.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return [t.clientX - r.left, t.clientY - r.top];
    };
    const down = e => {
      drawing.current = true;
      const c = ref.current.getContext('2d');
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      c.strokeStyle = '#000';
      c.beginPath();
      c.moveTo(...pos(e));
    };
    const move = e => {
      if (!drawing.current) return;
      const c = ref.current.getContext('2d');
      c.lineTo(...pos(e));
      c.stroke();
      setHas(true);
    };
    React.useEffect(() => {
      const c = ref.current;
      c.width = c.offsetWidth;
      c.height = 160;
    }, []);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("canvas", {
      ref: ref,
      onMouseDown: down,
      onMouseMove: move,
      onMouseUp: () => drawing.current = false,
      onMouseLeave: () => drawing.current = false,
      style: {
        width: '100%',
        height: 160,
        border: '2px dashed hsl(var(--border))',
        borderRadius: 12,
        background: '#fff',
        cursor: 'crosshair',
        display: 'block'
      }
    }), !has && /*#__PURE__*/React.createElement("span", {
      style: {
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14,
        pointerEvents: 'none'
      }
    }, "Podpisz tutaj"), has && /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "sm",
      style: {
        position: 'absolute',
        top: 8,
        right: 8
      },
      onClick: () => {
        const c = ref.current;
        c.getContext('2d').clearRect(0, 0, c.width, c.height);
        setHas(false);
      }
    }, "Wyczy\u015B\u0107"));
  }
  function DeliveryDetail({
    point,
    onBack,
    onConfirm
  }) {
    const [items, setItems] = React.useState(point.items);
    const ripe = point.items.filter(i => i.ripening);
    const [ack, setAck] = React.useState(!ripe.length);
    const total = items.reduce((s, i) => s + i.qty, 0);
    const upd = (id, d) => setItems(x => x.map(i => i.id === id ? {
      ...i,
      qty: Math.max(0, Math.min(point.items.find(o => o.id === id).qty, i.qty + d))
    } : i));
    const cap = {
      fontWeight: 700,
      fontSize: 14,
      textTransform: 'uppercase',
      letterSpacing: '.05em',
      color: 'hsl(var(--muted-foreground))'
    };
    const sq = {
      width: 56,
      height: 56,
      borderRadius: 12
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        marginBottom: 24
      }
    }, /*#__PURE__*/React.createElement(BackTitle, {
      title: point.name,
      subtitle: point.address,
      onBack: onBack
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("h3", {
      style: cap
    }, "Towar do wydania (", total, " szt)"), items.map(it => /*#__PURE__*/React.createElement(Card, {
      key: it.id,
      variant: "strong"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 48,
        height: 48,
        borderRadius: 12,
        background: it.color
      }
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 18
      }
    }, it.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Partia: 7f3a9c21\u2026"))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: sq,
      disabled: it.qty === 0,
      onClick: () => upd(it.id, -1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Minus",
        size: 24
      })
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        width: 48,
        textAlign: 'center',
        fontSize: 24,
        fontWeight: 900
      }
    }, it.qty), /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: sq,
      disabled: it.qty >= point.items.find(o => o.id === it.id).qty,
      onClick: () => upd(it.id, 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Plus",
        size: 24
      })
    }))))), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 24
      }
    }, /*#__PURE__*/React.createElement("h3", {
      style: {
        ...cap,
        marginBottom: 12
      }
    }, "Podpis Odbiorcy"), /*#__PURE__*/React.createElement(SignaturePad, null))), /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'sticky',
        bottom: 0,
        background: 'hsl(var(--background))',
        padding: '16px 0 24px',
        borderTop: '1px solid hsl(var(--border))',
        marginTop: 24
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      style: {
        height: 56,
        fontSize: 18
      },
      onClick: () => onConfirm(point.id)
    }, "Potwierd\u017A dostaw\u0119")), !ack && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "ldw-overlay"
    }), /*#__PURE__*/React.createElement("div", {
      role: "alertdialog",
      className: "ldw-dialog"
    }, /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__header"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "ldw-dialog__title",
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Clock",
      size: 20,
      color: "var(--status-amber)"
    }), "Produkt w fazie dojrzewania"), /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__desc",
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("p", null, "Niekt\xF3re partie w tym zam\xF3wieniu s\u0105 ", /*#__PURE__*/React.createElement("strong", null, "\u015Bwie\u017Ce (<18h od produkcji)"), ":"), /*#__PURE__*/React.createElement("ul", {
      style: {
        margin: 0,
        paddingLeft: 20
      }
    }, ripe.map(r => /*#__PURE__*/React.createElement("li", {
      key: r.id
    }, /*#__PURE__*/React.createElement("strong", null, r.name), " \u2014 ", r.ripening, "h od produkcji"))), /*#__PURE__*/React.createElement("p", null, "Potwierd\u017A, aby kontynuowa\u0107 kompletacj\u0119 i dostaw\u0119. Klient zosta\u0142 poinformowany o \u015Bwie\u017Co\u015Bci partii."))), /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__footer"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      onClick: onBack
    }, "Anuluj"), /*#__PURE__*/React.createElement(Button, {
      onClick: () => setAck(true)
    }, "Potwierdzam \u2014 kontynuuj")))));
  }
  function MapPlaceholder({
    points,
    onSelect
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        minHeight: 500,
        height: '100%',
        borderRadius: 12,
        border: '2px dashed hsl(var(--border))',
        background: 'hsl(var(--muted))',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 24,
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Map",
      size: 40,
      color: "hsl(var(--muted-foreground))"
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))',
        maxWidth: 280
      }
    }, "Mapa trasy (DeliveryMap) \u2014 nie odtworzona w UI kit."));
  }
  function DriverRoute({
    onLogout,
    role = 'KIEROWCA',
    embedded = false
  }) {
    const [points, setPoints] = React.useState(POINTS.map(p => ({
      ...p,
      status: 'pending'
    })));
    const [active, setActive] = React.useState(null);
    const [view, setView] = React.useState('route');
    const [toast, showToast] = useKitToast();
    const point = points.find(p => p.id === active);
    const confirm = id => {
      const p = points.find(x => x.id === id);
      setPoints(x => x.map(q => q.id === id ? {
        ...q,
        status: 'delivered',
        deliveredAt: '11:24'
      } : q));
      setActive(null);
      showToast({
        title: 'Dostawa potwierdzona!',
        description: p.name + ' - towar wydany'
      });
    };
    const pending = points.filter(p => p.status === 'pending').length;
    const body = point ? /*#__PURE__*/React.createElement(DeliveryDetail, {
      key: point.id,
      point: point,
      onBack: () => setActive(null),
      onConfirm: confirm
    }) : view === 'returns' ? /*#__PURE__*/React.createElement(NotRecreated, {
      name: "Zwroty"
    }) : /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(TruckInventory, {
      points: points
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        textTransform: 'uppercase',
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))',
        marginBottom: 12
      }
    }, "Punkty Dostawy (", pending, " pozosta\u0142o)"), /*#__PURE__*/React.createElement(DeliveryList, {
      points: points,
      onStart: setActive
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'sticky',
        top: 96
      }
    }, /*#__PURE__*/React.createElement(MapPlaceholder, null)));
    const content = /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, !embedded && /*#__PURE__*/React.createElement(PageHero, {
      title: view === 'route' ? 'Moja Trasa' : 'Zwroty',
      description: /*#__PURE__*/React.createElement(React.Fragment, null, "sobota, 5 grudnia", /*#__PURE__*/React.createElement("span", {
        style: {
          display: 'block',
          fontSize: 14,
          fontWeight: 400,
          color: 'hsl(var(--brand-black) / .6)',
          marginTop: 4
        }
      }, "Twoja dzienna trasa dostaw \u2014 przegl\u0105daj punkty na mapie, realizuj dostawy z potwierdzeniem i podpisem, zg\u0142aszaj zwroty niesprzedanego towaru."))
    }), !point && !embedded && /*#__PURE__*/React.createElement(SegBar, {
      track: false,
      value: view,
      onChange: setView,
      items: [{
        value: 'route',
        label: 'Trasa',
        icon: 'MapPin'
      }, {
        value: 'returns',
        label: 'Zwroty',
        icon: 'RotateCcw'
      }]
    }), body, toast);
    if (embedded) return content;
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: role,
      userName: "Krzysztof W\xF3jcik",
      onLogout: onLogout
    }, content);
  }
  window.DriverRoute = DriverRoute;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Driver.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Layout.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    AppHeader,
    ConnectionStatus,
    Button,
    Icon,
    Toast,
    Card
  } = window.LodowatoDesignSystem_3fea07;
  function DashboardLayout({
    role,
    userName,
    onLogout,
    offline,
    children
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        minHeight: '100vh',
        background: 'hsl(var(--content))'
      }
    }, offline && /*#__PURE__*/React.createElement(ConnectionStatus, {
      status: "offline"
    }), /*#__PURE__*/React.createElement(AppHeader, {
      role: role,
      userName: userName,
      onLogout: onLogout
    }), /*#__PURE__*/React.createElement("main", {
      style: {
        maxWidth: 1400,
        margin: '0 auto',
        padding: '32px 16px'
      }
    }, children));
  }
  function BackTitle({
    title,
    subtitle,
    onBack
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      onClick: onBack,
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "ArrowLeft",
        size: 20
      })
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
      style: {
        fontWeight: 900,
        fontSize: 20,
        textTransform: 'uppercase',
        letterSpacing: 0
      }
    }, title), subtitle && /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, subtitle)));
  }
  /* Black-active segmented bar (Driver view toggle, Logistics tab bar) */
  function SegBar({
    items,
    value,
    onChange,
    track = true
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: track ? 4 : 8,
        background: track ? 'hsl(var(--muted))' : 'transparent',
        borderRadius: 12,
        padding: track ? 4 : 0,
        flexWrap: 'wrap'
      }
    }, items.map(t => {
      const on = value === t.value;
      return /*#__PURE__*/React.createElement("button", {
        key: t.value,
        type: "button",
        onClick: () => onChange(t.value),
        style: {
          all: 'unset',
          boxSizing: 'border-box',
          flex: '1 1 0',
          minWidth: 110,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: track ? '10px 8px' : '12px 8px',
          borderRadius: track ? 8 : 12,
          fontSize: 14,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '.025em',
          cursor: 'pointer',
          fontFamily: 'var(--font-sans)',
          transition: 'background 150ms, color 150ms',
          background: on ? 'hsl(var(--primary))' : track ? 'transparent' : 'hsl(var(--muted))',
          color: on ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
          boxShadow: on && track ? 'var(--shadow-sm)' : 'none'
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: t.icon,
        size: 16,
        strokeWidth: on ? 2.5 : 2
      }), t.label);
    }));
  }
  function useKitToast() {
    const [t, setT] = React.useState(null);
    React.useEffect(() => {
      if (!t) return;
      const id = setTimeout(() => setT(null), 3500);
      return () => clearTimeout(id);
    }, [t]);
    const node = t && /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'fixed',
        right: 16,
        bottom: 16,
        zIndex: 100,
        width: 'min(420px, calc(100% - 32px))'
      }
    }, /*#__PURE__*/React.createElement(Toast, _extends({}, t, {
      onClose: () => setT(null)
    })));
    return [node, setT];
  }
  function NotRecreated({
    name
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        borderStyle: 'dashed'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '48px 24px',
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14
      }
    }, "Zak\u0142adka ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000'
      }
    }, name), " nie jest odtworzona w UI kit \u2014 zobacz \u017Ar\xF3d\u0142o w repozytorium."));
  }
  const ripeningBadge = (label = 'DOJRZEWANIE') => ({
    background: 'var(--status-amber-100)',
    color: 'var(--status-amber-800)',
    borderColor: 'var(--status-amber-300)'
  });
  Object.assign(window, {
    DashboardLayout,
    BackTitle,
    SegBar,
    useKitToast,
    NotRecreated,
    ripeningBadge
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Layout.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Login.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    Card,
    Button,
    Input,
    Label,
    Icon
  } = window.LodowatoDesignSystem_3fea07;
  function LoginScreen({
    onLogin
  }) {
    const [mode, setMode] = React.useState('login');
    const [show, setShow] = React.useState(false);
    const [email, setEmail] = React.useState('');
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const submit = e => {
      e.preventDefault();
      if (!email.includes('@')) {
        setError('Nieprawidłowy email lub hasło');
        return;
      }
      setError('');
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        const e = email.toLowerCase();
        const map = [['b2b', 'b2b'], ['admin', 'admin'], ['prezes', 'admin'], ['prod', 'production'], ['magazyn', 'warehouse'], ['kierowca', 'driver'], ['logist', 'logistics'], ['nowy', 'pending']];
        const hit = map.find(([k]) => e.includes(k));
        onLogin(hit ? hit[1] : 'pos');
      }, 700);
    };
    const eye = /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "ldw-input-trail",
      onClick: () => setShow(!show)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: show ? 'EyeOff' : 'Eye',
      size: 20
    }));
    const back = /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => {
        setMode('login');
        setError('');
      },
      style: {
        all: 'unset',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 14,
        fontWeight: 500,
        color: 'hsl(var(--muted-foreground))',
        marginBottom: 16
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "ArrowLeft",
      size: 16
    }), "Powr\xF3t do logowania");
    const field = (id, label, props, trailing) => /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true,
      htmlFor: id
    }, label), /*#__PURE__*/React.createElement(Input, _extends({
      id: id,
      size: "lg",
      trailing: trailing
    }, props)));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        minHeight: '100vh',
        background: 'hsl(var(--brand-peach))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        position: 'relative',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "polka-dots",
      style: {
        position: 'absolute',
        inset: 0
      }
    }), /*#__PURE__*/React.createElement(Card, {
      variant: "elevated",
      style: {
        width: '100%',
        maxWidth: 448,
        position: 'relative',
        zIndex: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '32px 24px 8px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'center',
        marginBottom: 16
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 40,
      strokeWidth: 2.5
    })), /*#__PURE__*/React.createElement("h1", {
      style: {
        fontSize: 36,
        lineHeight: '40px',
        fontWeight: 900,
        letterSpacing: '-0.025em'
      }
    }, "LODOWATO"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))',
        marginTop: 8,
        fontWeight: 500
      }
    }, "System operacyjny produkcji lod\xF3w")), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '24px 32px 32px'
      }
    }, /*#__PURE__*/React.createElement("form", {
      onSubmit: submit,
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      }
    }, mode !== 'login' && back, mode === 'register' && /*#__PURE__*/React.createElement("h2", {
      style: {
        fontSize: 20,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '.05em'
      }
    }, "Rejestracja"), mode === 'reset' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h2", {
      style: {
        fontSize: 20,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '.05em'
      }
    }, "Reset Has\u0142a"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Wprowad\u017A adres email powi\u0105zany z Twoim kontem. Wy\u015Blemy link do resetowania has\u0142a.")), mode === 'register' && field('name', 'Imię i Nazwisko', {
      placeholder: 'Jan Kowalski'
    }), field('email', 'Adres Email', {
      type: 'email',
      placeholder: 'twoj@email.pl',
      value: email,
      onChange: e => setEmail(e.target.value)
    }), mode !== 'reset' && field('pw', 'Hasło', {
      type: show ? 'text' : 'password',
      placeholder: mode === 'register' ? 'Minimum 6 znaków' : '••••••'
    }, eye), mode === 'register' && field('pw2', 'Powtórz Hasło', {
      type: show ? 'text' : 'password',
      placeholder: 'Powtórz hasło'
    }), error && /*#__PURE__*/React.createElement("div", {
      style: {
        background: 'hsl(var(--brand-red) / .1)',
        border: '1px solid hsl(var(--brand-red) / .2)',
        borderRadius: 12,
        padding: 12
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--brand-red))',
        fontWeight: 500,
        textAlign: 'center'
      }
    }, error)), /*#__PURE__*/React.createElement(Button, {
      type: "submit",
      variant: "brand",
      size: "lg",
      block: true,
      disabled: loading
    }, mode === 'login' ? loading ? 'Logowanie...' : 'Zaloguj się' : mode === 'register' ? 'Zarejestruj się' : 'Wyślij link'), mode === 'login' && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        paddingTop: 8
      }
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setMode('reset'),
      style: {
        all: 'unset',
        cursor: 'pointer',
        textAlign: 'center',
        fontSize: 14,
        fontWeight: 500,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Zapomnia\u0142e\u015B has\u0142a?"), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 1,
        background: 'hsl(var(--border))',
        margin: '8px 0'
      }
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Nie masz konta?", ' ', /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setMode('register'),
      style: {
        all: 'unset',
        cursor: 'pointer',
        color: '#000',
        fontWeight: 700
      }
    }, "Zarejestruj si\u0119"))), mode === 'register' && /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Po rejestracji sprawd\u017A swoj\u0105 skrzynk\u0119 email, aby potwierdzi\u0107 konto.")))));
  }
  window.LoginScreen = LoginScreen;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Login.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Logistics.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Badge,
    Button,
    Icon,
    Tooltip
  } = window.LodowatoDesignSystem_3fea07;
  const TABS = [['panel', 'Panel', 'LayoutDashboard'], ['freezer', 'Mroźnia', 'Snowflake'], ['picking', 'Zamówienia', 'Package'], ['vehicle', 'Auto', 'Truck'], ['route', 'Moja Trasa', 'MapPin'], ['returns', 'Zwroty', 'RotateCcw']].map(([value, label, icon]) => ({
    value,
    label,
    icon
  }));
  const LABELS = {
    submitted: 'Złożone',
    accepted: 'Przyjęte',
    ready_for_dispatch: 'Spakowane',
    in_route: 'W dostawie'
  };
  const VARIANT = {
    submitted: 'outline',
    accepted: 'secondary',
    ready_for_dispatch: 'default',
    in_route: 'secondary'
  };
  const ORDERS = [{
    id: 'o1',
    client: 'Lodziarnia Molo',
    source: 'b2b',
    status: 'submitted',
    date: '06.12.2026',
    items: [['Śmietanka', 4], ['Pistacja', 2, true]]
  }, {
    id: 'o2',
    client: 'Kawiarnia Port',
    source: 'b2b',
    status: 'accepted',
    date: '06.12.2026',
    items: [['Czekolada', 3], ['Truskawka', 2]]
  }, {
    id: 'o3',
    client: 'POS Rynek Sopot',
    source: 'pos',
    status: 'accepted',
    empty: 7,
    items: [['Mango sorbet', 2], ['Śmietanka', 1]]
  }];
  function Summary({
    orders,
    onNavigate
  }) {
    const cards = [['Zamówienia B2B', orders.filter(o => o.source === 'b2b' && o.status !== 'in_route').length, 'Package', 'picking', 'var(--status-blue)'], ['Dostawy dziś', 3, 'Truck', 'vehicle', 'var(--status-emerald)'], ['Na aucie', 14, 'Snowflake', 'vehicle', 'var(--status-amber)'], ['Alerty', 0, 'AlertTriangle', 'picking', 'hsl(var(--destructive))']];
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 12
      }
    }, cards.map(([l, v, i, t, c]) => /*#__PURE__*/React.createElement(Card, {
      key: l,
      variant: "strong",
      interactive: true,
      onClick: () => onNavigate(t)
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 48,
        height: 48,
        borderRadius: 12,
        background: c,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: i,
      size: 24,
      color: "#fff"
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 30,
        fontWeight: 900
      }
    }, v), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))',
        textAlign: 'center'
      }
    }, l)))));
  }
  function OrderCard({
    o,
    onAccept,
    onReady,
    onDispatch
  }) {
    const pos = o.source === 'pos';
    const actBtn = {
      flex: 1,
      height: 48
    };
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 700
      }
    }, o.client), /*#__PURE__*/React.createElement(Badge, {
      variant: pos ? 'secondary' : 'default',
      style: {
        fontSize: 10,
        padding: '0 6px'
      }
    }, pos ? 'POS' : 'B2B')), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Badge, {
      variant: VARIANT[o.status]
    }, LABELS[o.status]), o.date && /*#__PURE__*/React.createElement(Badge, {
      variant: "secondary"
    }, o.date)))), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, pos && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement(Badge, {
      variant: "secondary",
      icon: "Snowflake",
      style: {
        fontWeight: 700
      }
    }, "Pe\u0142ne 12"), /*#__PURE__*/React.createElement(Badge, {
      variant: "secondary",
      icon: "Layers",
      style: {
        fontWeight: 700
      }
    }, "Resztki 5"), /*#__PURE__*/React.createElement(Badge, {
      variant: "outline",
      icon: "Box",
      style: {
        fontWeight: 700
      }
    }, "Puste ", o.empty), /*#__PURE__*/React.createElement(Badge, {
      variant: "outline",
      style: {
        fontWeight: 700
      }
    }, "17/28")), pos && /*#__PURE__*/React.createElement(Tooltip, {
      content: 'Punkt zgłosił ' + o.empty + ' pustych kuwet do odbioru'
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        borderRadius: 10,
        border: '1px solid var(--status-amber-300)',
        background: 'var(--status-amber-50)',
        padding: '8px 12px',
        color: '#78350F',
        width: '100%',
        minWidth: 260
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Box",
      size: 16
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.05em'
      }
    }, "Odbierz puste:"), /*#__PURE__*/React.createElement("span", {
      style: {
        marginLeft: 'auto',
        fontSize: 16,
        fontWeight: 900
      }
    }, o.empty))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 4
      }
    }, o.items.map(([n, q, ripe]) => /*#__PURE__*/React.createElement("div", {
      key: n,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 4
      }
    }, pos && /*#__PURE__*/React.createElement(Badge, {
      variant: "outline",
      style: {
        fontSize: 10,
        padding: '0 4px'
      }
    }, "KAT"), n, ripe && /*#__PURE__*/React.createElement(Badge, {
      icon: "Clock",
      style: {
        background: 'var(--status-amber-100)',
        color: 'var(--status-amber-800)',
        borderColor: 'var(--status-amber-300)',
        fontSize: 10,
        padding: '0 6px'
      }
    }, "DOJRZEWA")), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700
      }
    }, pos ? 'brak ' + q + ' szt.' : q + ' szt.')))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, o.status === 'submitted' && /*#__PURE__*/React.createElement(Button, {
      size: "lg",
      style: actBtn,
      icon: "Check",
      onClick: () => onAccept(o)
    }, "Przyjmij zam\xF3wienie"), o.status === 'accepted' && /*#__PURE__*/React.createElement(React.Fragment, null, !pos && /*#__PURE__*/React.createElement(Button, {
      size: "lg",
      variant: "outline",
      style: actBtn,
      icon: "CheckCircle",
      onClick: () => onReady(o)
    }, "Spakowane"), /*#__PURE__*/React.createElement(Button, {
      size: "lg",
      style: actBtn,
      icon: "Truck",
      onClick: () => onDispatch(o)
    }, pos ? 'Skompletuj' : 'Załaduj')), o.status === 'ready_for_dispatch' && !pos && /*#__PURE__*/React.createElement(Button, {
      size: "lg",
      style: actBtn,
      icon: "Truck",
      onClick: () => onDispatch(o)
    }, "Za\u0142aduj na auto"), o.status === 'in_route' && /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Za\u0142adowano na auto \u2014 trasa przypisana.")))));
  }
  function LogisticsDashboard({
    onLogout,
    role = 'LOGISTYKA'
  }) {
    const [tab, setTab] = React.useState('panel');
    const [orders, setOrders] = React.useState(ORDERS);
    const [ripeConfirm, setRipeConfirm] = React.useState(null);
    const [toast, showToast] = useKitToast();
    const set = (o, status, msg) => {
      setOrders(x => x.map(y => y.id === o.id ? {
        ...y,
        status
      } : y));
      showToast({
        title: msg
      });
    };
    const dispatch = o => {
      if (o.items.some(i => i[2]) && o.source === 'b2b') {
        setRipeConfirm(o);
        return;
      }
      set(o, 'in_route', 'Towar załadowany na auto');
    };
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: role,
      userName: "Ewa Kami\u0144ska",
      onLogout: onLogout
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 1152,
        margin: '0 auto',
        padding: '0 0 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: "Logistyka",
      description: "Zarz\u0105dzaj kompletacj\u0105 zam\xF3wie\u0144, za\u0142adunkiem auta, dostawami i zwrotami. Wybierz sekcj\u0119 z nawigacji poni\u017Cej."
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement(SegBar, {
      value: tab,
      onChange: setTab,
      items: TABS
    })), tab === 'panel' && /*#__PURE__*/React.createElement(Summary, {
      orders: orders,
      onNavigate: setTab
    }), tab === 'picking' && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Package",
      size: 20
    }), /*#__PURE__*/React.createElement("h2", {
      style: {
        fontSize: 18,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '.05em'
      }
    }, "Zam\xF3wienia")), orders.map(o => /*#__PURE__*/React.createElement(OrderCard, {
      key: o.id,
      o: o,
      onAccept: x => set(x, 'accepted', 'Zamówienie przyjęte do realizacji'),
      onReady: x => set(x, 'ready_for_dispatch', 'Zamówienie oznaczone jako spakowane'),
      onDispatch: dispatch
    }))), tab === 'route' && /*#__PURE__*/React.createElement(DriverRoute, {
      embedded: true
    }), !['panel', 'picking', 'route'].includes(tab) && /*#__PURE__*/React.createElement(NotRecreated, {
      name: TABS.find(t => t.value === tab).label
    })), ripeConfirm && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "ldw-overlay",
      onClick: () => setRipeConfirm(null)
    }), /*#__PURE__*/React.createElement("div", {
      role: "alertdialog",
      className: "ldw-dialog"
    }, /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__header"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "ldw-dialog__title",
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Clock",
      size: 20,
      color: "var(--status-amber)"
    }), "Towar w fazie dojrzewania"), /*#__PURE__*/React.createElement("p", {
      className: "ldw-dialog__desc"
    }, "Zam\xF3wienie zawiera smaki, kt\xF3rych partie s\u0105 ", /*#__PURE__*/React.createElement("strong", null, "\u015Bwie\u017Ce (<18h od produkcji)"), ":", /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement("strong", null, ripeConfirm.items.filter(i => i[2]).map(i => i[0]).join(', ')), /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement("br", null), "Mo\u017Cesz kontynuowa\u0107 za\u0142adunek \u2014 operacja zostanie zalogowana.")), /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__footer"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      onClick: () => setRipeConfirm(null)
    }, "Anuluj"), /*#__PURE__*/React.createElement(Button, {
      onClick: () => {
        set(ripeConfirm, 'in_route', 'Towar załadowany na auto');
        setRipeConfirm(null);
      }
    }, "Za\u0142aduj mimo to")))), toast);
  }
  window.LogisticsDashboard = LogisticsDashboard;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Logistics.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/LogisticsV2.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Card,
    CardHeader,
    CardContent,
    Badge,
    Button,
    Icon,
    Progress,
    Select,
    Table,
    Input
  } = window.LodowatoDesignSystem_3fea07;
  const COLS = [['submitted', 'Do przyjęcia', 'var(--status-amber)', 'Przyjmij', 'Check'], ['accepted', 'Do spakowania', 'var(--status-blue)', 'Spakowane', 'PackageCheck'], ['ready_for_dispatch', 'Do załadunku', 'var(--status-indigo)', 'Załaduj', 'Truck'], ['in_route', 'Na aucie', 'var(--status-violet)', null, null]];
  const NEXT = {
    submitted: 'accepted',
    accepted: 'ready_for_dispatch',
    ready_for_dispatch: 'in_route'
  };
  const ORD = [{
    id: 'A3F1',
    client: 'Lodziarnia Molo',
    src: 'B2B',
    status: 'submitted',
    date: 'jutro',
    items: [['Śmietanka', 4], ['Pistacja', 2, true]]
  }, {
    id: 'C71B',
    client: 'Hotel Bryza',
    src: 'B2B',
    status: 'submitted',
    date: 'pon.',
    items: [['Wanilia', 6]]
  }, {
    id: '9C2E',
    client: 'Kawiarnia Port',
    src: 'B2B',
    status: 'accepted',
    date: 'jutro',
    items: [['Czekolada', 3], ['Truskawka', 2]]
  }, {
    id: 'P-12',
    client: 'POS Rynek Sopot',
    src: 'POS',
    status: 'accepted',
    empty: 7,
    items: [['Mango sorbet', 2], ['Śmietanka', 1]]
  }, {
    id: '71BD',
    client: 'Bistro Plaża',
    src: 'B2B',
    status: 'ready_for_dispatch',
    date: 'dziś',
    items: [['Truskawka', 4]]
  }, {
    id: 'E04A',
    client: 'Lody u Ani',
    src: 'B2B',
    status: 'in_route',
    date: 'dziś',
    items: [['Śmietanka', 5], ['Czekolada', 3]]
  }, {
    id: 'D5A0',
    client: 'Restauracja Mewa',
    src: 'B2B',
    status: 'submitted',
    date: 'wt.',
    items: [['Słony karmel', 3], ['Tiramisu', 2, true]]
  }, {
    id: 'P-14',
    client: 'POS Plac Kaszubski',
    src: 'POS',
    status: 'submitted',
    empty: 3,
    items: [['Wanilia', 3], ['Słony karmel', 2]]
  }, {
    id: 'B88C',
    client: 'Cukiernia Słodka',
    src: 'B2B',
    status: 'ready_for_dispatch',
    date: 'dziś',
    items: [['Pistacja', 2], ['Mango sorbet', 2]]
  }, {
    id: 'P-11',
    client: 'POS Park Oliwski',
    src: 'POS',
    status: 'in_route',
    empty: 5,
    items: [['Truskawka', 2], ['Dyniowe', 1]]
  }];
  const FREEZER = [['Śmietanka', '#FEF3C7', 18, 0, 2], ['Wanilia Bourbon', '#FEF3C7', 16, 0, 0], ['Czekolada', '#92400E', 12, 3, 1], ['Mango sorbet', '#6EE7B7', 11, 0, 0], ['Truskawka', '#FECACA', 9, 0, 0], ['Słony karmel', '#FCD34D', 12, 0, 0], ['Pistacja', '#D1FAE5', 3, 6, 1], ['Tiramisu', '#C4B5FD', 2, 4, 0], ['Dyniowe', '#FDE68A', 3, 0, 0]];
  const LRETURNS = [{
    id: 'lr1',
    where: 'POS Rynek Sopot',
    what: 'Puste kuwety',
    qty: 7,
    when: 'przy dostawie 12:20'
  }, {
    id: 'lr2',
    where: 'POS Park Oliwski',
    what: 'Puste kuwety',
    qty: 5,
    when: 'przy dostawie 13:40'
  }, {
    id: 'lr3',
    where: 'Lodziarnia Molo',
    what: 'Truskawka — reklamacja (miękka)',
    qty: 1,
    when: 'jutro'
  }, {
    id: 'lr4',
    where: 'POS Plac Kaszubski',
    what: 'Puste kuwety',
    qty: 3,
    when: 'jutro',
    done: true
  }];
  function OrderTile({
    o,
    onNext
  }) {
    const col = COLS.find(c => c[0] === o.status);
    const qty = o.items.reduce((s, i) => s + i[1], 0);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: '#fff',
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        boxShadow: 'var(--shadow-sm)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        minWidth: 0,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, o.client), /*#__PURE__*/React.createElement(Badge, {
      variant: o.src === 'B2B' ? 'default' : 'secondary',
      style: {
        fontSize: 10,
        padding: '0 6px'
      }
    }, o.src)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 3
      }
    }, o.items.map(([n, q, ripe]) => /*#__PURE__*/React.createElement("div", {
      key: n,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 13,
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        minWidth: 0
      }
    }, n, ripe && /*#__PURE__*/React.createElement(Icon, {
      name: "Clock",
      size: 12,
      color: "var(--status-amber)"
    })), /*#__PURE__*/React.createElement("b", null, q)))), o.empty && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        borderRadius: 8,
        background: 'var(--status-amber-50)',
        border: '1px solid var(--status-amber-300)',
        padding: '4px 8px',
        fontSize: 11,
        fontWeight: 700,
        textTransform: 'uppercase',
        color: '#78350F'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Box",
      size: 12
    }), "Odbierz puste: ", o.empty), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, /*#__PURE__*/React.createElement("span", null, "#", o.id, o.date ? ' · ' + o.date : ''), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        color: '#000'
      }
    }, qty, " kuw")), col[3] && /*#__PURE__*/React.createElement(Button, {
      size: "sm",
      variant: o.status === 'ready_for_dispatch' ? 'brand' : 'default',
      block: true,
      icon: col[4],
      onClick: () => onNext(o)
    }, col[3]));
  }
  function Board({
    orders,
    onNext
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(200px, 1fr))',
        gap: 12,
        overflowX: 'auto'
      }
    }, COLS.map(([k, l, c]) => {
      const list = orders.filter(o => o.status === k);
      return /*#__PURE__*/React.createElement("div", {
        key: k,
        style: {
          background: 'hsl(var(--muted))',
          borderRadius: 12,
          padding: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          minHeight: 200
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '2px 4px'
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 10,
          height: 10,
          borderRadius: 9999,
          background: c
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          ...capS,
          color: '#000',
          fontSize: 11
        }
      }, l), /*#__PURE__*/React.createElement("span", {
        style: {
          marginLeft: 'auto',
          ...numS(14)
        }
      }, list.length)), list.map(o => /*#__PURE__*/React.createElement(OrderTile, {
        key: o.id,
        o: o,
        onNext: onNext
      })), list.length === 0 && /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))',
          textAlign: 'center',
          padding: '16px 0'
        }
      }, "Pusto"));
    }));
  }
  function TruckCard({
    orders,
    onNav
  }) {
    const loaded = orders.filter(o => o.status === 'in_route').reduce((s, o) => s + o.items.reduce((a, i) => a + i[1], 0), 0);
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Truck",
      right: /*#__PURE__*/React.createElement(Button, {
        variant: "link",
        size: "sm",
        onClick: () => onNav('vehicle')
      }, "Szczeg\xF3\u0142y")
    }, "Auto 1")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: capS
    }, "Za\u0142adunek"), /*#__PURE__*/React.createElement("span", {
      style: numS(14)
    }, loaded, " / 40 kuw")), /*#__PURE__*/React.createElement(Progress, {
      value: loaded / 40 * 100,
      height: 8
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 36,
        height: 36,
        borderRadius: 9999,
        background: 'hsl(var(--brand-peach))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "User",
      size: 18
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, "Krzysztof W\xF3jcik"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Wyjazd planowany 11:30"))))));
  }
  const STOPS = [['Lody u Ani', 'Sopot, Bema 4', 'done', '10:05'], ['Bistro Plaża', 'Sopot, Plażowa 1', 'next', '11:50'], ['POS Rynek Sopot', 'Plac Przyjaciół Sopotu 3', 'todo', '12:20'], ['Cukiernia Słodka', 'Sopot, Haffnera 12', 'todo', '12:45'], ['Kawiarnia Port', 'Gdynia, Portowa 8', 'todo', '13:10'], ['POS Park Oliwski', 'Gdańsk, Opata Rybińskiego 1', 'todo', '13:40']];
  function RouteCard() {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Route"
    }, "Trasa dzisiaj")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column'
      }
    }, STOPS.map(([n, a, s, t], i) => /*#__PURE__*/React.createElement("div", {
      key: n,
      style: {
        display: 'flex',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 28,
        height: 28,
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 900,
        background: s === 'done' ? '#DCFCE7' : s === 'next' ? '#000' : 'hsl(var(--muted))',
        color: s === 'done' ? '#16A34A' : s === 'next' ? '#fff' : '#000'
      }
    }, s === 'done' ? /*#__PURE__*/React.createElement(Icon, {
      name: "Check",
      size: 14
    }) : i + 1), i < STOPS.length - 1 && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 2,
        flex: 1,
        minHeight: 16,
        background: 'hsl(var(--border))'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        paddingBottom: 14
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        color: s === 'done' ? 'hsl(var(--muted-foreground))' : '#000'
      }
    }, n), /*#__PURE__*/React.createElement("span", {
      style: {
        ...numS(12),
        color: 'hsl(var(--muted-foreground))'
      }
    }, t)), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, a)))))));
  }
  function FreezerView() {
    const [q, setQ] = React.useState('');
    const rows = FREEZER.filter(r => r[0].toLowerCase().includes(q.toLowerCase())).map((r, i) => ({
      id: i,
      r
    }));
    const reserved = name => ORD.filter(o => o.status !== 'in_route').reduce((s, o) => s + o.items.filter(i => i[0].startsWith(name.split(' ')[0])).reduce((a, i) => a + i[1], 0), 0);
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Snowflake",
      right: /*#__PURE__*/React.createElement("div", {
        style: {
          width: 240
        }
      }, /*#__PURE__*/React.createElement(Input, {
        icon: "Search",
        placeholder: "Szukaj smaku...",
        value: q,
        onChange: e => setQ(e.target.value)
      }))
    }, "Dost\u0119pne do kompletacji"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "B2B dostaje tylko pe\u0142ne partie. Dojrzewaj\u0105ce (<18h) wymagaj\u0105 potwierdzenia przy za\u0142adunku.")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      columns: [{
        key: 'n',
        label: th('Smak'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 24,
            height: 24,
            borderRadius: 8,
            background: r[1]
          }
        }), /*#__PURE__*/React.createElement("b", null, r[0]))
      }, {
        key: 'f',
        label: th('Pełne gotowe'),
        align: 'center',
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: numS(18)
        }, r[2])
      }, {
        key: 'r',
        label: th('Dojrzewa'),
        align: 'center',
        render: ({
          r
        }) => r[3] ? /*#__PURE__*/React.createElement(Badge, {
          icon: "Clock",
          style: {
            background: 'var(--status-amber-100)',
            color: 'var(--status-amber-800)'
          }
        }, r[3]) : /*#__PURE__*/React.createElement("span", {
          style: {
            color: 'hsl(var(--muted-foreground))'
          }
        }, "\u2014")
      }, {
        key: 'l',
        label: th('Resztki'),
        align: 'center',
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: numS(16)
        }, r[4])
      }, {
        key: 'z',
        label: th('Zarezerwowane'),
        align: 'center',
        render: ({
          r
        }) => {
          const z = reserved(r[0]);
          return /*#__PURE__*/React.createElement("span", {
            style: {
              ...numS(16),
              color: z > r[2] ? 'hsl(var(--brand-red))' : '#000'
            }
          }, z || '—');
        }
      }, {
        key: 'w',
        label: th('Wolne'),
        align: 'right',
        render: ({
          r
        }) => {
          const v = r[2] - reserved(r[0]);
          return /*#__PURE__*/React.createElement("span", {
            style: {
              ...numS(18),
              color: v < 0 ? 'hsl(var(--brand-red))' : '#059669'
            }
          }, v);
        }
      }],
      rows: rows
    }))));
  }
  function ReturnsView({
    list,
    onPick
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 16,
        alignItems: 'start'
      }
    }, list.map(r => /*#__PURE__*/React.createElement(Card, {
      key: r.id,
      variant: "strong",
      style: r.done ? {
        opacity: .6
      } : null
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8,
        alignItems: 'flex-start'
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 900,
        fontSize: 15,
        textTransform: 'uppercase'
      }
    }, r.where), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, r.when)), r.done ? /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-emerald)',
        color: '#fff'
      },
      icon: "Check"
    }, "Odebrano") : /*#__PURE__*/React.createElement(Badge, {
      variant: "outline"
    }, "Do odbioru")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 44,
        height: 44,
        borderRadius: 12,
        background: r.what.startsWith('Puste') ? 'var(--status-amber-100)' : 'hsl(var(--brand-red) / .1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: r.what.startsWith('Puste') ? 'Box' : 'AlertCircle',
      size: 22,
      color: r.what.startsWith('Puste') ? 'var(--status-amber-700)' : 'hsl(var(--brand-red))'
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontWeight: 600,
        fontSize: 14
      }
    }, r.what), /*#__PURE__*/React.createElement("span", {
      style: numS(22)
    }, r.qty)), !r.done && /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      block: true,
      icon: "Check",
      onClick: () => onPick(r)
    }, "Odebrano")))));
  }
  function LogisticsV2() {
    const [active, setActive] = React.useState('dashboard');
    const [orders, setOrders] = React.useState(ORD);
    const [ripe, setRipe] = React.useState(null);
    const [rets, setRets] = React.useState(LRETURNS);
    const [toast, showToast] = useKitToast();
    const count = s => orders.filter(o => o.status === s).length;
    const groups = [{
      group: 'Dzień',
      items: [{
        value: 'dashboard',
        label: 'Pulpit',
        icon: 'LayoutDashboard'
      }, {
        value: 'picking',
        label: 'Kompletacja',
        icon: 'Package',
        count: count('submitted') + count('accepted') + count('ready_for_dispatch')
      }, {
        value: 'vehicle',
        label: 'Auto',
        icon: 'Truck'
      }, {
        value: 'route',
        label: 'Trasy',
        icon: 'Route'
      }]
    }, {
      group: 'Ruchy',
      items: [{
        value: 'returns',
        label: 'Zwroty i puste',
        icon: 'RotateCcw',
        count: rets.filter(r => !r.done).length
      }, {
        value: 'freezer',
        label: 'Stan mroźni',
        icon: 'Snowflake'
      }]
    }];
    const MSG = {
      accepted: 'Zamówienie przyjęte do realizacji',
      ready_for_dispatch: 'Oznaczono jako spakowane',
      in_route: 'Towar załadowany na auto'
    };
    const move = o => {
      const n = NEXT[o.status];
      setOrders(x => x.map(y => y.id === o.id ? {
        ...y,
        status: n
      } : y));
      showToast({
        title: MSG[n],
        description: o.client + ' · #' + o.id
      });
    };
    const onNext = o => {
      if (o.status === 'ready_for_dispatch' && o.items.some(i => i[2])) {
        setRipe(o);
        return;
      }
      move(o);
    };
    const label = groups.flatMap(g => g.items).find(i => i.value === active).label;
    return /*#__PURE__*/React.createElement(SidebarShell, {
      role: "LOGISTYKA",
      userName: "Ewa Kami\u0144ska",
      groups: groups,
      active: active,
      onNav: setActive
    }, active === 'dashboard' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Logistyka",
      description: 'sobota, 5 grudnia · ' + count('submitted') + ' do przyjęcia, ' + count('accepted') + ' do spakowania, ' + count('ready_for_dispatch') + ' do załadunku'
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(StatTile, {
      label: "Do przyj\u0119cia",
      value: count('submitted'),
      tone: count('submitted') ? 'amber' : null,
      icon: "Inbox"
    }), /*#__PURE__*/React.createElement(StatTile, {
      label: "W kompletacji",
      value: count('accepted') + count('ready_for_dispatch'),
      icon: "Package"
    }), /*#__PURE__*/React.createElement(StatTile, {
      label: "Na aucie",
      value: orders.filter(o => o.status === 'in_route').reduce((s, o) => s + o.items.reduce((a, i) => a + i[1], 0), 0),
      unit: "kuw",
      icon: "Truck"
    }), /*#__PURE__*/React.createElement(StatTile, {
      label: "Puste do odbioru",
      value: rets.filter(r => !r.done && r.what.startsWith('Puste')).reduce((a, r) => a + r.qty, 0),
      unit: "kuw",
      icon: "Box"
    })), /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Package",
      right: /*#__PURE__*/React.createElement(Button, {
        variant: "link",
        size: "sm",
        onClick: () => setActive('picking')
      }, "Pe\u0142ny widok")
    }, "Kompletacja")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement(Board, {
      orders: orders,
      onNext: onNext
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(TruckCard, {
      orders: orders,
      onNav: setActive
    }), /*#__PURE__*/React.createElement(RouteCard, null))), active === 'picking' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Kompletacja",
      description: "Przesuwaj zam\xF3wienia przez kolejne etapy: przyj\u0119cie, pakowanie, za\u0142adunek na auto."
    }), /*#__PURE__*/React.createElement(Board, {
      orders: orders,
      onNext: onNext
    })), active === 'vehicle' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Auto",
      description: "Za\u0142adunek i przypisanie kierowcy."
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(TruckCard, {
      orders: orders,
      onNav: setActive
    }), /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "UserCheck"
    }, "Kierowca")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(Select, {
      defaultValue: "kw",
      options: [{
        value: 'kw',
        label: 'Krzysztof Wójcik'
      }, {
        value: 'mz',
        label: 'Michał Zając'
      }]
    }), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      block: true,
      icon: "Send",
      onClick: () => showToast({
        title: 'Trasa przypisana do kierowcy'
      })
    }, "Przypisz tras\u0119")))))), active === 'route' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Trasy",
      description: "Kolejno\u015B\u0107 dostaw i status na \u017Cywo."
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 560
      }
    }, /*#__PURE__*/React.createElement(RouteCard, null))), active === 'returns' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Zwroty i puste kuwety",
      description: "Co zabra\u0107 z punkt\xF3w przy okazji dostaw: puste kuwety i reklamowany towar."
    }), /*#__PURE__*/React.createElement(ReturnsView, {
      list: rets,
      onPick: r => {
        setRets(a => a.map(x => x.id === r.id ? {
          ...x,
          done: true
        } : x));
        showToast({
          title: 'Odebrano',
          description: r.where + ' · ' + r.qty + ' szt'
        });
      }
    })), active === 'freezer' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Stan mro\u017Ani",
      description: "Ile mo\u017Cna dzi\u015B skompletowa\u0107 \u2014 pe\u0142ne partie minus rezerwacje z otwartych zam\xF3wie\u0144."
    }), /*#__PURE__*/React.createElement(FreezerView, null)), ripe && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "ldw-overlay",
      onClick: () => setRipe(null)
    }), /*#__PURE__*/React.createElement("div", {
      role: "alertdialog",
      className: "ldw-dialog"
    }, /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__header"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "ldw-dialog__title",
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Clock",
      size: 20,
      color: "var(--status-amber)"
    }), "Towar w fazie dojrzewania"), /*#__PURE__*/React.createElement("p", {
      className: "ldw-dialog__desc"
    }, "Zam\xF3wienie zawiera partie ", /*#__PURE__*/React.createElement("strong", null, "\u015Bwie\u017Ce (<18h od produkcji)"), ": ", /*#__PURE__*/React.createElement("strong", null, ripe.items.filter(i => i[2]).map(i => i[0]).join(', ')), ". Mo\u017Cesz kontynuowa\u0107 za\u0142adunek \u2014 operacja zostanie zalogowana.")), /*#__PURE__*/React.createElement("div", {
      className: "ldw-dialog__footer"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      onClick: () => setRipe(null)
    }, "Anuluj"), /*#__PURE__*/React.createElement(Button, {
      onClick: () => {
        move(ripe);
        setRipe(null);
      }
    }, "Za\u0142aduj mimo to")))), toast);
  }
  window.LogisticsV2 = LogisticsV2;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/LogisticsV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/MobileShell.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    Button,
    Icon,
    Toast
  } = window.LodowatoDesignSystem_3fea07;
  const DEVICES = {
    phone: {
      w: 390,
      h: 844,
      r: 44,
      b: 10
    },
    tablet: {
      w: 1180,
      h: 820,
      r: 28,
      b: 12
    }
  };
  function DeviceFrame({
    device,
    label,
    children
  }) {
    const d = DEVICES[device];
    const W = d.w + d.b * 2,
      H = d.h + d.b * 2;
    const [vw, setVw] = React.useState(() => document.documentElement.clientWidth || 1280);
    React.useLayoutEffect(() => {
      const el = document.documentElement;
      const h = () => {
        const w = el.clientWidth;
        if (w > 100) setVw(w);
      };
      h();
      const ro = new ResizeObserver(h);
      ro.observe(el);
      window.addEventListener('resize', h);
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', h);
      };
    }, []);
    const scale = vw > 100 ? Math.max(0.3, Math.min(1, (vw - 48) / W)) : 1;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.05em',
        color: '#6b6b6b'
      }
    }, label, scale < 1 ? ' · ' + Math.round(scale * 100) + '%' : ''), /*#__PURE__*/React.createElement("div", {
      style: {
        width: W * scale,
        height: H * scale,
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        left: 0,
        top: 0,
        transform: 'scale(' + scale + ')',
        transformOrigin: 'top left',
        width: W,
        height: H,
        borderRadius: d.r,
        border: d.b + 'px solid #111',
        boxShadow: 'var(--shadow-2xl)',
        overflow: 'hidden',
        background: 'hsl(var(--content))',
        position: 'relative',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: d.w,
        height: d.h,
        position: 'relative',
        overflow: 'hidden',
        display: 'flex'
      }
    }, children))));
  }
  function MTopBar({
    place,
    right
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        height: 56,
        flexShrink: 0,
        background: 'hsl(var(--brand-peach))',
        borderBottom: '1px solid hsl(var(--brand-black) / .1)',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 16px'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 18,
        fontWeight: 900,
        letterSpacing: '-0.025em'
      }
    }, "LODOWATO"), /*#__PURE__*/React.createElement("span", {
      style: {
        width: 1,
        height: 20,
        background: 'hsl(var(--brand-black) / .2)'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        minWidth: 0,
        fontSize: 12,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.05em',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, place), right);
  }
  function NavBtn({
    it,
    on,
    onClick,
    rail
  }) {
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: onClick,
      style: {
        all: 'unset',
        boxSizing: 'border-box',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        minHeight: rail ? 76 : 64,
        flex: rail ? 'none' : 1,
        width: rail ? '100%' : 'auto',
        fontFamily: 'var(--font-sans)',
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 56,
        height: 32,
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: on ? '#000' : 'transparent',
        transition: 'background 150ms',
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: it.icon,
      size: 22,
      strokeWidth: on ? 2.5 : 2,
      color: on ? '#fff' : '#000'
    }), it.badge ? /*#__PURE__*/React.createElement("span", {
      style: {
        position: 'absolute',
        top: -4,
        right: 6,
        minWidth: 18,
        height: 18,
        padding: '0 5px',
        borderRadius: 9999,
        background: 'hsl(var(--brand-red))',
        color: '#fff',
        fontSize: 11,
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '2px solid #fff'
      }
    }, it.badge) : null), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: on ? 900 : 700,
        textTransform: 'uppercase',
        letterSpacing: '.03em',
        color: on ? '#000' : 'hsl(var(--muted-foreground))'
      }
    }, it.label));
  }

  /* items: [{ value, label, icon, badge }] */
  function MobileApp({
    device,
    place,
    items,
    value,
    onChange,
    children,
    bottom,
    overlay,
    topRight
  }) {
    const tablet = device === 'tablet';
    const scrollRef = React.useRef(null);
    React.useEffect(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    }, [value]);
    const content = /*#__PURE__*/React.createElement("div", {
      ref: scrollRef,
      style: {
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: tablet ? 24 : 16
      }
    }, children);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement(MTopBar, {
      place: place,
      right: topRight
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minHeight: 0,
        display: 'flex'
      }
    }, tablet && /*#__PURE__*/React.createElement("nav", {
      style: {
        width: 104,
        flexShrink: 0,
        background: '#fff',
        borderRight: '2px solid hsl(var(--border))',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: '12px 0'
      }
    }, items.map(it => /*#__PURE__*/React.createElement(NavBtn, {
      key: it.value,
      it: it,
      rail: true,
      on: value === it.value,
      onClick: () => onChange(it.value)
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column'
      }
    }, content, bottom && /*#__PURE__*/React.createElement("div", {
      style: {
        flexShrink: 0,
        padding: tablet ? '12px 24px' : '12px 16px',
        background: '#fff',
        borderTop: '1px solid hsl(var(--border))'
      }
    }, bottom))), !tablet && /*#__PURE__*/React.createElement("nav", {
      style: {
        flexShrink: 0,
        display: 'flex',
        background: '#fff',
        borderTop: '2px solid hsl(var(--border))',
        padding: '4px 4px 16px'
      }
    }, items.map(it => /*#__PURE__*/React.createElement(NavBtn, {
      key: it.value,
      it: it,
      on: value === it.value,
      onClick: () => onChange(it.value)
    }))), overlay);
  }
  function MSheet({
    open,
    onClose,
    title,
    children,
    tablet
  }) {
    if (!open) return null;
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      onClick: onClose,
      style: {
        position: 'absolute',
        inset: 0,
        background: 'rgb(0 0 0 / .6)',
        zIndex: 40,
        animation: 'ldw-overlay-in 200ms'
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        zIndex: 41,
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        padding: 20,
        boxShadow: 'var(--shadow-2xl)',
        ...(tablet ? {
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: 440,
          borderRadius: 16
        } : {
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: '20px 20px 0 0',
          maxHeight: '90%',
          overflowY: 'auto',
          paddingBottom: 28
        })
      }
    }, !tablet && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 40,
        height: 4,
        borderRadius: 9999,
        background: 'hsl(var(--border))',
        alignSelf: 'center',
        marginTop: -8
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }
    }, /*#__PURE__*/React.createElement("h2", {
      style: {
        fontSize: 20,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '-0.01em'
      }
    }, title), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: onClose,
      style: {
        all: 'unset',
        cursor: 'pointer',
        width: 44,
        height: 44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 9999,
        background: 'hsl(var(--muted))'
      },
      "aria-label": "Zamknij"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "X",
      size: 20
    }))), children));
  }
  function BigStepper({
    value,
    onChange,
    min = 0,
    max = 999,
    size = 56,
    unit
  }) {
    const b = {
      width: size,
      height: size,
      borderRadius: 14,
      border: '2px solid hsl(var(--input))',
      flexShrink: 0
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: b,
      disabled: value <= min,
      onClick: () => onChange(value - 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Minus",
        size: 24
      })
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        minWidth: size + 8,
        textAlign: 'center',
        fontWeight: 900,
        fontSize: size >= 56 ? 28 : 22,
        fontVariantNumeric: 'tabular-nums'
      }
    }, value, unit && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))',
        marginLeft: 2
      }
    }, unit)), /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: b,
      disabled: value >= max,
      onClick: () => onChange(value + 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Plus",
        size: 24
      })
    }));
  }
  function MToast({
    toast,
    onClose
  }) {
    if (!toast) return null;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        left: 12,
        right: 12,
        top: 68,
        zIndex: 60,
        display: 'flex',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Toast, _extends({}, toast, {
      onClose: onClose
    })));
  }
  function useMToast() {
    const [t, setT] = React.useState(null);
    React.useEffect(() => {
      if (!t) return;
      const id = setTimeout(() => setT(null), 3000);
      return () => clearTimeout(id);
    }, [t]);
    return [t, setT];
  }
  const mH = s => ({
    fontSize: s,
    fontWeight: 900,
    textTransform: 'uppercase',
    letterSpacing: '-0.01em'
  });
  const mCap = {
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '.05em',
    color: 'hsl(var(--muted-foreground))'
  };
  Object.assign(window, {
    DEVICES,
    DeviceFrame,
    MobileApp,
    MSheet,
    BigStepper,
    MToast,
    useMToast,
    mH,
    mCap
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/MobileShell.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/POS.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    PageHero,
    Badge,
    ActionTile,
    Card,
    SummaryTile,
    Progress,
    Icon,
    Table,
    Button,
    Input,
    Dialog,
    PinPad,
    Toast
  } = window.LodowatoDesignSystem_3fea07;
  const POS_STOCK = [{
    id: 1,
    name: 'Śmietanka',
    color: '#FEF3C7',
    top: 2450,
    bottom: 3100,
    units: 4
  }, {
    id: 2,
    name: 'Pistacja',
    color: '#D1FAE5',
    top: 1800,
    bottom: 0,
    units: 2
  }, {
    id: 3,
    name: 'Truskawka',
    color: '#FECACA',
    top: 2100,
    bottom: 2900,
    units: 3
  }, {
    id: 4,
    name: 'Czekolada belgijska',
    color: '#92400E',
    top: 900,
    bottom: 0,
    units: 1
  }, {
    id: 5,
    name: 'Mango sorbet',
    color: '#6EE7B7',
    top: 2600,
    bottom: 1500,
    units: 2
  }];
  function SectionBar({
    label,
    icon,
    occupied,
    capacity
  }) {
    const pct = Math.round(occupied / capacity * 100);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '1px solid hsl(var(--brand-black) / .1)',
        padding: 10,
        background: 'hsl(var(--card))'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: 14
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 10,
        textTransform: 'uppercase',
        fontWeight: 700,
        letterSpacing: '.05em'
      }
    }, label)), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        fontWeight: 900,
        fontVariantNumeric: 'tabular-nums'
      }
    }, occupied, " / ", capacity)), /*#__PURE__*/React.createElement(Progress, {
      value: pct,
      height: 6
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginTop: 4
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        color: 'hsl(var(--muted-foreground))'
      }
    }, pct, "%"), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Wolne: ", /*#__PURE__*/React.createElement("span", {
      style: {
        color: '#000'
      }
    }, capacity - occupied))));
  }
  function ContainersSummary() {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("h3", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '.05em',
        fontSize: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Package",
      size: 16
    }), "Podsumowanie kuwet"), /*#__PURE__*/React.createElement(Badge, {
      variant: "outline",
      icon: "CheckCircle2",
      style: {
        fontSize: 10
      }
    }, "Stan bie\u017C\u0105cy od ostatniej inwentaryzacji")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(SummaryTile, {
      icon: "Snowflake",
      label: "Pe\u0142ne kuwety",
      value: 12
    }), /*#__PURE__*/React.createElement(SummaryTile, {
      icon: "Layers",
      label: "Resztki",
      value: 5
    }), /*#__PURE__*/React.createElement(SummaryTile, {
      icon: "Box",
      label: "Puste kuwety",
      value: 7
    }), /*#__PURE__*/React.createElement(SummaryTile, {
      icon: "Package",
      label: "\u0141\u0105cznie z lodami",
      value: 17,
      highlight: true
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(SectionBar, {
      label: "Witryna",
      icon: "Layers",
      occupied: 10,
      capacity: 12
    }), /*#__PURE__*/React.createElement(SectionBar, {
      label: "Szafa",
      icon: "Snowflake",
      occupied: 7,
      capacity: 16
    }))));
  }
  function POSMain({
    onAction,
    delivered
  }) {
    const pending = delivered ? 0 : 2;
    const actions = [['stock', 'STAN PUNKTU', 'IceCream', 'Sprawdź stany na punkcie', false], ['inventory', 'INWENTARYZACJA', 'ClipboardCheck', 'Wpisz stan faktyczny', true], ['shortages', 'BRAKI', 'AlertTriangle', '3 braków', true], ['deliveries', 'DOSTAWY', 'PackageCheck', pending ? pending + ' do potwierdzenia' : 'Potwierdź odbiór dostaw', pending > 0], ['dry', 'MAGAZYN SUCHY', 'Warehouse', 'Zgłoś stany produktów suchych', false], ['history', 'HISTORIA', 'History', 'Inwentaryzacje i dostawy', false]];
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(ContainersSummary, null), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(max(150px, calc((100% - 32px) / 3)), 1fr))',
        gap: 16,
        maxWidth: 896,
        margin: '0 auto',
        width: '100%'
      }
    }, actions.map(([id, l, i, d, h]) => /*#__PURE__*/React.createElement(ActionTile, {
      key: id,
      icon: i,
      label: l,
      description: d,
      highlight: h,
      onClick: () => onAction(id)
    }))));
  }
  function POSStock({
    onBack
  }) {
    const grams = POS_STOCK.reduce((s, i) => s + i.top + i.bottom, 0);
    const units = POS_STOCK.reduce((s, i) => s + i.units, 0);
    const box = {
      borderRadius: 12,
      border: '2px solid hsl(var(--brand-black) / .1)',
      padding: 12,
      textAlign: 'center'
    };
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 768,
        margin: '0 auto',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(BackTitle, {
      title: "Stan punktu",
      onBack: onBack
    }), /*#__PURE__*/React.createElement(ContainersSummary, null), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: box
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        textTransform: 'uppercase',
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Witryna"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 24,
        fontWeight: 900
      }
    }, grams, " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 700
      }
    }, "g"))), /*#__PURE__*/React.createElement("div", {
      style: box
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        textTransform: 'uppercase',
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Szafa"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 24,
        fontWeight: 900
      }
    }, units, " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 700
      }
    }, "kuw")))), /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--brand-black) / .1)',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      columns: [{
        key: 'name',
        label: th('Smak'),
        render: r => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 16,
            height: 16,
            borderRadius: 9999,
            border: '1px solid hsl(var(--border))',
            background: r.color
          }
        }), /*#__PURE__*/React.createElement("span", {
          style: {
            fontWeight: 500
          }
        }, r.name))
      }, {
        key: 'top',
        label: th('Góra (g)'),
        align: 'right'
      }, {
        key: 'bottom',
        label: th('Dół (g)'),
        align: 'right'
      }, {
        key: 'units',
        label: th('Szafa (kuw)'),
        align: 'right',
        render: r => /*#__PURE__*/React.createElement("b", {
          style: {
            fontVariantNumeric: 'tabular-nums'
          }
        }, r.units)
      }],
      rows: POS_STOCK
    })));
  }
  function POSInventory({
    onBack,
    onDone
  }) {
    const [pinOpen, setPinOpen] = React.useState(false);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxWidth: 768,
        margin: '0 auto',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(BackTitle, {
      title: "Inwentaryzacja",
      onBack: onBack
    }), /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, POS_STOCK.slice(0, 4).map(f => /*#__PURE__*/React.createElement("div", {
      key: f.id,
      style: {
        display: 'grid',
        gridTemplateColumns: 'minmax(0,1.4fr) repeat(3, minmax(0,1fr))',
        gap: 8,
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 16,
        height: 16,
        flexShrink: 0,
        borderRadius: 9999,
        border: '1px solid hsl(var(--border))',
        background: f.color
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, f.name)), /*#__PURE__*/React.createElement(Input, {
      type: "number",
      placeholder: "G\xF3ra g",
      defaultValue: f.top
    }), /*#__PURE__*/React.createElement(Input, {
      type: "number",
      placeholder: "D\xF3\u0142 g",
      defaultValue: f.bottom || ''
    }), /*#__PURE__*/React.createElement(Input, {
      type: "number",
      placeholder: "Szafa",
      defaultValue: f.units
    }))))), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      icon: "ClipboardCheck",
      onClick: () => setPinOpen(true)
    }, "Zatwierd\u017A inwentaryzacj\u0119"), /*#__PURE__*/React.createElement(Dialog, {
      open: pinOpen,
      onOpenChange: setPinOpen,
      maxWidth: 448,
      title: "Podaj PIN pracownika",
      titleAlign: "center",
      titleStyle: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 20
      }
    }, /*#__PURE__*/React.createElement(PinPad, {
      onCancel: () => setPinOpen(false),
      onSubmit: p => {
        if (p !== '1234') return false;
        setPinOpen(false);
        onDone();
      }
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Demo PIN: 1234")));
  }
  function POSDashboard({
    onLogout
  }) {
    const [view, setView] = React.useState('main');
    const [toast, setToast] = React.useState(null);
    const [delivered, setDelivered] = React.useState(false);
    React.useEffect(() => {
      if (!toast) return;
      const t = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(t);
    }, [toast]);
    const onAction = id => {
      if (id === 'stock' || id === 'inventory') setView(id);else if (id === 'deliveries' && !delivered) {
        setDelivered(true);
        setToast({
          title: 'Dostawa potwierdzona',
          description: '2 dostawy przyjęte na stan punktu.'
        });
      }
    };
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: "PUNKT SPRZEDA\u017BY",
      userName: "Anna Nowak",
      onLogout: onLogout
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      title: "POS Rynek Sopot",
      description: "Panel Punktu Sprzeda\u017Cy \u2014 aktualny stan, braki na \u017Cywo, dostawy i historia operacyjna."
    }, /*#__PURE__*/React.createElement(Badge, {
      variant: "outline",
      style: {
        background: 'rgb(255 255 255 / .8)',
        fontWeight: 700
      }
    }, "Stan: 17 szt"), /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'hsl(var(--brand-red))',
        color: '#fff',
        fontWeight: 700
      }
    }, "2 niski stan")), view === 'main' && /*#__PURE__*/React.createElement(POSMain, {
      onAction: onAction,
      delivered: delivered
    }), view === 'stock' && /*#__PURE__*/React.createElement(POSStock, {
      onBack: () => setView('main')
    }), view === 'inventory' && /*#__PURE__*/React.createElement(POSInventory, {
      onBack: () => setView('main'),
      onDone: () => {
        setView('main');
        setToast({
          title: 'Inwentaryzacja zapisana',
          description: 'Stan punktu został zaktualizowany.'
        });
      }
    })), toast && /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'fixed',
        right: 16,
        bottom: 16,
        zIndex: 100,
        width: 'min(420px, calc(100% - 32px))'
      }
    }, /*#__PURE__*/React.createElement(Toast, _extends({}, toast, {
      onClose: () => setToast(null)
    }))));
  }
  window.POSDashboard = POSDashboard;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/POS.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/POSV2.jsx
try { (() => {
(() => {
  const {
    Button,
    Icon,
    Badge,
    Progress,
    Input,
    PinPad
  } = window.LodowatoDesignSystem_3fea07;
  const STOCK = [{
    id: 1,
    name: 'Śmietanka',
    color: '#FEF3C7',
    top: 2450,
    bottom: 3100,
    units: 4
  }, {
    id: 2,
    name: 'Pistacja',
    color: '#D1FAE5',
    top: 1800,
    bottom: 0,
    units: 1
  }, {
    id: 3,
    name: 'Truskawka',
    color: '#FECACA',
    top: 2100,
    bottom: 2900,
    units: 3
  }, {
    id: 4,
    name: 'Czekolada',
    color: '#92400E',
    top: 900,
    bottom: 0,
    units: 1
  }, {
    id: 5,
    name: 'Mango sorbet',
    color: '#6EE7B7',
    top: 2600,
    bottom: 1500,
    units: 2
  }, {
    id: 6,
    name: 'Słony karmel',
    color: '#FCD34D',
    top: 1200,
    bottom: 2000,
    units: 2
  }];
  const DELIVERIES = [{
    id: 'd1',
    from: 'Mroźnia Centralna · Auto 1',
    eta: 'dziś 12:20',
    items: [['Pistacja', '#D1FAE5', 3], ['Czekolada', '#92400E', 2], ['Śmietanka', '#FEF3C7', 2]]
  }, {
    id: 'd2',
    from: 'Mroźnia Centralna · Auto 1',
    eta: 'jutro 09:00',
    items: [['Mango sorbet', '#6EE7B7', 2]]
  }];
  const isLow = s => s.units <= 1;
  const box = {
    background: '#fff',
    borderRadius: 16,
    border: '2px solid hsl(var(--border))'
  };
  function TaskRow({
    icon,
    title,
    sub,
    done,
    hl,
    onClick
  }) {
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: onClick,
      style: {
        all: 'unset',
        boxSizing: 'border-box',
        cursor: 'pointer',
        width: '100%',
        minHeight: 76,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: 14,
        borderRadius: 16,
        border: '2px solid ' + (done ? 'hsl(var(--border))' : hl ? '#000' : 'hsl(var(--brand-black) / .1)'),
        background: done ? 'hsl(var(--muted))' : hl ? 'hsl(var(--brand-peach) / .2)' : '#fff'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 48,
        height: 48,
        borderRadius: 14,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        background: done ? '#DCFCE7' : hl ? '#000' : 'hsl(var(--brand-peach))'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: done ? 'Check' : icon,
      size: 24,
      color: done ? '#16A34A' : hl ? '#fff' : '#000'
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'block',
        fontSize: 16,
        fontWeight: 900,
        textTransform: 'uppercase',
        color: done ? 'hsl(var(--muted-foreground))' : '#000'
      }
    }, title), /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'block',
        fontSize: 13,
        color: 'hsl(var(--muted-foreground))',
        marginTop: 2
      }
    }, sub)), !done && /*#__PURE__*/React.createElement(Icon, {
      name: "ChevronRight",
      size: 22
    }));
  }
  function Containers({
    tablet
  }) {
    const tile = (l, v, i, hl) => /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        borderWidth: 1,
        padding: 12,
        background: hl ? 'hsl(var(--brand-peach) / .3)' : '#fff'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        ...mCap,
        fontSize: 10
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: i,
      size: 14
    }), l), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 24,
        fontWeight: 900
      }
    }, v));
    const bar = (l, o, c) => /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, l), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        fontSize: 14
      }
    }, o, "/", c)), /*#__PURE__*/React.createElement(Progress, {
      value: o / c * 100,
      height: 8
    }));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        ...mH(14),
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        letterSpacing: '.05em'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Package",
      size: 18
    }), "Kuwety"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 8
      }
    }, tile('Pełne', 12, 'Snowflake'), tile('Resztki', 5, 'Layers'), tile('Puste', 7, 'Box', true)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 16
      }
    }, bar('Witryna', 10, 12), bar('Szafa', 7, 16)));
  }
  function StartView({
    tablet,
    invDone,
    delivPending,
    go
  }) {
    const tasks = /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, "Dzi\u015B do zrobienia"), /*#__PURE__*/React.createElement(TaskRow, {
      icon: "ClipboardCheck",
      title: "Inwentaryzacja",
      sub: invDone ? 'Zrobione o 09:12' : 'Poranna — jeszcze nie zrobiona',
      hl: !invDone,
      done: invDone,
      onClick: () => go('inv')
    }), /*#__PURE__*/React.createElement(TaskRow, {
      icon: "PackageCheck",
      title: "Dostawy",
      sub: delivPending ? delivPending + ' do potwierdzenia' : 'Wszystko przyjęte',
      hl: delivPending > 0,
      done: !delivPending,
      onClick: () => go('deliv')
    }), /*#__PURE__*/React.createElement(TaskRow, {
      icon: "AlertTriangle",
      title: "Braki",
      sub: "2 smaki z niskim stanem",
      onClick: () => go('stock')
    }));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: mH(tablet ? 28 : 24)
    }, "Dzie\u0144 dobry, Anna"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))',
        fontWeight: 500
      }
    }, "sobota, 5 grudnia \xB7 POS Rynek Sopot")), tablet ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1.2fr 1fr',
        gap: 20,
        alignItems: 'start'
      }
    }, tasks, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, "Stan punktu"), /*#__PURE__*/React.createElement(Containers, {
      tablet: true
    }))) : /*#__PURE__*/React.createElement(React.Fragment, null, tasks, /*#__PURE__*/React.createElement(Containers, null)));
  }
  function StockView({
    tablet
  }) {
    const [q, setQ] = React.useState('');
    const list = STOCK.filter(s => s.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.units - b.units);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: mH(22)
    }, "Stan punktu"), /*#__PURE__*/React.createElement(Input, {
      size: "lg",
      icon: "Search",
      placeholder: "Szukaj smaku...",
      value: q,
      onChange: e => setQ(e.target.value)
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: tablet ? 'repeat(2, 1fr)' : '1fr',
        gap: 10
      }
    }, list.map(s => /*#__PURE__*/React.createElement("div", {
      key: s.id,
      style: {
        ...box,
        borderColor: isLow(s) ? 'hsl(var(--brand-red) / .4)' : 'hsl(var(--border))',
        padding: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 44,
        height: 44,
        borderRadius: 12,
        background: s.color,
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 16
      }
    }, s.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 13,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Witryna ", ((s.top + s.bottom) / 1000).toFixed(1).replace('.', ','), " kg")), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'right'
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 24,
        fontWeight: 900,
        color: isLow(s) ? 'hsl(var(--brand-red))' : '#000'
      }
    }, s.units), /*#__PURE__*/React.createElement("p", {
      style: {
        ...mCap,
        fontSize: 10
      }
    }, "w szafie"))))));
  }
  function InvField({
    label,
    value,
    onChange,
    unit
  }) {
    return /*#__PURE__*/React.createElement("label", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, label), /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("input", {
      inputMode: "numeric",
      value: value,
      onChange: e => onChange(e.target.value.replace(/[^0-9]/g, '')),
      className: "ldw-input ldw-input--xl",
      style: {
        height: 64,
        fontSize: 28,
        fontWeight: 900,
        textAlign: 'center',
        paddingRight: 40
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        position: 'absolute',
        right: 14,
        top: '50%',
        transform: 'translateY(-50%)',
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))'
      }
    }, unit)));
  }
  function InventoryView({
    tablet,
    step,
    setStep,
    vals,
    setVals,
    done,
    onFinish
  }) {
    if (done) return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        paddingTop: 60,
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 88,
        height: 88,
        borderRadius: 9999,
        background: '#DCFCE7',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Check",
      size: 44,
      color: "#16A34A",
      strokeWidth: 2.5
    })), /*#__PURE__*/React.createElement("p", {
      style: mH(22)
    }, "Inwentaryzacja zapisana"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Stan punktu zosta\u0142 zaktualizowany o 09:12."));
    const s = STOCK[step];
    const v = vals[s.id];
    const set = (k, x) => setVals({
      ...vals,
      [s.id]: {
        ...v,
        [k]: x
      }
    });
    const form = /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 18
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 56,
        height: 56,
        borderRadius: 16,
        background: s.color
      }
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: mCap
    }, "Smak ", step + 1, " z ", STOCK.length), /*#__PURE__*/React.createElement("p", {
      style: mH(24)
    }, s.name))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(InvField, {
      label: "Witryna g\xF3ra",
      unit: "g",
      value: v.top,
      onChange: x => set('top', x)
    }), /*#__PURE__*/React.createElement(InvField, {
      label: "Witryna d\xF3\u0142",
      unit: "g",
      value: v.bottom,
      onChange: x => set('bottom', x)
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: mCap
    }, "Szafa (kuwety)"), /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        padding: 10,
        display: 'flex',
        justifyContent: 'center'
      }
    }, /*#__PURE__*/React.createElement(BigStepper, {
      value: v.units,
      onChange: x => set('units', x),
      size: 64
    }))));
    if (!tablet) return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, STOCK.map((x, i) => /*#__PURE__*/React.createElement("span", {
      key: x.id,
      style: {
        flex: 1,
        height: 6,
        borderRadius: 9999,
        background: i <= step ? '#000' : 'hsl(var(--border))'
      }
    }))), form);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '300px 1fr',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        gap: 2
      }
    }, STOCK.map((x, i) => /*#__PURE__*/React.createElement("button", {
      key: x.id,
      type: "button",
      onClick: () => setStep(i),
      style: {
        all: 'unset',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        padding: '0 12px',
        borderRadius: 12,
        background: i === step ? '#000' : 'transparent',
        color: i === step ? '#fff' : '#000'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 24,
        height: 24,
        borderRadius: 8,
        background: x.color,
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontWeight: 700
      }
    }, x.name), i < step && /*#__PURE__*/React.createElement(Icon, {
      name: "Check",
      size: 18,
      color: i === step ? '#fff' : '#16A34A'
    })))), /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        padding: 24
      }
    }, form));
  }
  function DeliveriesView({
    tablet,
    received,
    onConfirm
  }) {
    const [qty, setQty] = React.useState(() => Object.fromEntries(DELIVERIES.map(d => [d.id, d.items.map(i => i[2])])));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: mH(22)
    }, "Dostawy"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: tablet ? 'repeat(2, 1fr)' : '1fr',
        gap: 14,
        alignItems: 'start'
      }
    }, DELIVERIES.map(d => {
      const done = received[d.id];
      const today = d.eta.startsWith('dziś');
      return /*#__PURE__*/React.createElement("div", {
        key: d.id,
        style: {
          ...box,
          borderColor: !done && today ? '#000' : 'hsl(var(--border))',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          opacity: done ? .7 : 1
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          gap: 8,
          alignItems: 'flex-start'
        }
      }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 900,
          fontSize: 16
        }
      }, d.eta), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 13,
          color: 'hsl(var(--muted-foreground))'
        }
      }, d.from)), done ? /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: 'var(--status-emerald)',
          color: '#fff'
        },
        icon: "Check"
      }, "Przyj\u0119to ", done) : /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: today ? 'var(--status-violet)' : 'hsl(var(--muted))',
          color: today ? '#fff' : '#000'
        }
      }, today ? 'W drodze' : 'Zaplanowana')), d.items.map(([n, c], i) => /*#__PURE__*/React.createElement("div", {
        key: n,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 36,
          height: 36,
          borderRadius: 10,
          background: c,
          flexShrink: 0
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          flex: 1,
          fontWeight: 700
        }
      }, n), done || !today ? /*#__PURE__*/React.createElement("span", {
        style: {
          fontWeight: 900,
          fontSize: 20
        }
      }, qty[d.id][i]) : /*#__PURE__*/React.createElement(BigStepper, {
        value: qty[d.id][i],
        max: d.items[i][2],
        size: 48,
        onChange: x => setQty({
          ...qty,
          [d.id]: qty[d.id].map((y, j) => j === i ? x : y)
        })
      }))), !done && today && /*#__PURE__*/React.createElement(Button, {
        variant: "brand",
        size: "lg",
        block: true,
        style: {
          height: 56,
          fontSize: 16
        },
        icon: "PackageCheck",
        onClick: () => onConfirm(d, qty[d.id])
      }, "Potwierd\u017A odbi\xF3r"));
    })));
  }
  function MoreView({
    onLogout
  }) {
    const row = (i, l, danger, onClick) => /*#__PURE__*/React.createElement("button", {
      key: l,
      type: "button",
      onClick: onClick,
      style: {
        all: 'unset',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        minHeight: 60,
        padding: '0 16px',
        borderTop: '1px solid hsl(var(--border))',
        color: danger ? 'hsl(var(--brand-red))' : '#000'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: i,
      size: 22
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontWeight: 700,
        fontSize: 16
      }
    }, l), !danger && /*#__PURE__*/React.createElement(Icon, {
      name: "ChevronRight",
      size: 20,
      color: "hsl(var(--muted-foreground))"
    }));
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: mH(22)
    }, "Wi\u0119cej"), /*#__PURE__*/React.createElement("div", {
      style: {
        ...box,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }
    }, [['AlertTriangle', 'Zgłoś brak'], ['Warehouse', 'Magazyn suchy'], ['History', 'Historia']].map(([i, l]) => row(i, l)), row('LogOut', 'Wyloguj', true, onLogout)));
  }
  function POSV2({
    device
  }) {
    const tablet = device === 'tablet';
    const [tab, setTab] = React.useState('start');
    const [step, setStep] = React.useState(0);
    const [vals, setVals] = React.useState(() => Object.fromEntries(STOCK.map(s => [s.id, {
      top: String(s.top),
      bottom: String(s.bottom),
      units: s.units
    }])));
    const [invDone, setInvDone] = React.useState(false);
    const [pin, setPin] = React.useState(false);
    const [received, setReceived] = React.useState({});
    const [toast, setToast] = useMToast();
    const delivPending = DELIVERIES.filter(d => d.eta.startsWith('dziś') && !received[d.id]).length;
    const items = [{
      value: 'start',
      label: 'Start',
      icon: 'Home'
    }, {
      value: 'stock',
      label: 'Stan',
      icon: 'IceCream'
    }, {
      value: 'inv',
      label: 'Inwent.',
      icon: 'ClipboardCheck',
      badge: invDone ? 0 : 1
    }, {
      value: 'deliv',
      label: 'Dostawy',
      icon: 'PackageCheck',
      badge: delivPending
    }, {
      value: 'more',
      label: 'Więcej',
      icon: 'Menu'
    }];
    const last = step === STOCK.length - 1;
    const bottom = tab === 'inv' && !invDone ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "lg",
      style: {
        height: 56,
        flex: 1
      },
      disabled: step === 0,
      icon: "ChevronLeft",
      onClick: () => setStep(step - 1)
    }, "Wstecz"), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      style: {
        height: 56,
        flex: 2
      },
      iconRight: last ? null : 'ChevronRight',
      icon: last ? 'Check' : null,
      onClick: () => last ? setPin(true) : setStep(step + 1)
    }, last ? 'Zatwierdź' : 'Dalej')) : null;
    const overlay = /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(MSheet, {
      open: pin,
      tablet: tablet,
      onClose: () => setPin(false),
      title: "PIN pracownika"
    }, /*#__PURE__*/React.createElement(PinPad, {
      onCancel: () => setPin(false),
      onSubmit: p => {
        if (p !== '1234') return false;
        setPin(false);
        setInvDone(true);
        setToast({
          title: 'Inwentaryzacja zapisana',
          description: 'Stan punktu zaktualizowany.'
        });
      }
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Demo PIN: 1234")), /*#__PURE__*/React.createElement(MToast, {
      toast: toast,
      onClose: () => setToast(null)
    }));
    return /*#__PURE__*/React.createElement(MobileApp, {
      device: device,
      place: "POS Rynek Sopot",
      items: items,
      value: tab,
      onChange: setTab,
      bottom: bottom,
      overlay: overlay,
      topRight: /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: 'hsl(var(--brand-red))',
          color: '#fff'
        }
      }, "2 niski")
    }, tab === 'start' && /*#__PURE__*/React.createElement(StartView, {
      tablet: tablet,
      invDone: invDone,
      delivPending: delivPending,
      go: setTab
    }), tab === 'stock' && /*#__PURE__*/React.createElement(StockView, {
      tablet: tablet
    }), tab === 'inv' && /*#__PURE__*/React.createElement(InventoryView, {
      tablet: tablet,
      step: step,
      setStep: setStep,
      vals: vals,
      setVals: setVals,
      done: invDone
    }), tab === 'deliv' && /*#__PURE__*/React.createElement(DeliveriesView, {
      tablet: tablet,
      received: received,
      onConfirm: (d, q) => {
        setReceived({
          ...received,
          [d.id]: '12:24'
        });
        setToast({
          title: 'Dostawa przyjęta',
          description: q.reduce((a, b) => a + b, 0) + ' kuwet na stanie punktu'
        });
      }
    }), tab === 'more' && /*#__PURE__*/React.createElement(MoreView, null));
  }
  window.POSV2 = POSV2;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/POSV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Pending.jsx
try { (() => {
(() => {
  const {
    Card,
    Button,
    Icon
  } = window.LodowatoDesignSystem_3fea07;
  function PendingApproval({
    onLogout,
    onApproved
  }) {
    const [busy, setBusy] = React.useState(false);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        minHeight: '100vh',
        background: 'hsl(var(--brand-peach))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        position: 'relative',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "polka-dots",
      style: {
        position: 'absolute',
        inset: 0
      }
    }), /*#__PURE__*/React.createElement(Card, {
      variant: "elevated",
      style: {
        width: '100%',
        maxWidth: 448,
        position: 'relative',
        zIndex: 10,
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '32px 24px 8px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'center',
        marginBottom: 16
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 40,
      strokeWidth: 2.5
    })), /*#__PURE__*/React.createElement("h1", {
      style: {
        fontSize: 30,
        lineHeight: '36px',
        fontWeight: 900,
        letterSpacing: '-0.025em',
        textTransform: 'uppercase'
      }
    }, "Witaj, Jan!")), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '16px 32px 32px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 80,
        height: 80,
        background: 'hsl(var(--brand-peach))',
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Hourglass",
      size: 40,
      strokeWidth: 2.5
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 18,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '.025em'
      }
    }, "Oczekiwanie na nadanie roli"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))',
        lineHeight: 1.625
      }
    }, "Administrator zosta\u0142 powiadomiony o rejestracji, niezw\u0142ocznie zostanie Ci nadana rola."), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))',
        paddingTop: 8
      }
    }, "Zalogowano jako: ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600,
        color: '#000'
      }
    }, "uzytkownik@example.com"))), /*#__PURE__*/React.createElement("div", {
      style: {
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        paddingTop: 8
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      disabled: busy,
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "RefreshCw",
        size: 16,
        className: busy ? 'ldw-spin' : ''
      }),
      onClick: () => {
        setBusy(true);
        setTimeout(() => {
          setBusy(false);
          onApproved && onApproved();
        }, 900);
      }
    }, busy ? 'Sprawdzanie...' : 'Sprawdź status'), /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "lg",
      block: true,
      icon: "LogOut",
      onClick: onLogout
    }, "Wyloguj si\u0119")))));
  }
  window.PendingApproval = PendingApproval;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Pending.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Production.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Tabs,
    Input,
    Select,
    FlavorTile,
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Badge,
    Button,
    Icon,
    Dialog,
    Textarea,
    Table
  } = window.LodowatoDesignSystem_3fea07;
  const FLAVORS = [{
    id: 1,
    name: 'Śmietanka',
    color: '#FEF3C7',
    cat: 'Klasyczne',
    full: 24,
    left: 3
  }, {
    id: 2,
    name: 'Truskawka',
    color: '#FECACA',
    cat: 'Owocowe',
    full: 18,
    left: 2
  }, {
    id: 3,
    name: 'Czekolada',
    color: '#92400E',
    cat: 'Czekoladowe',
    full: 15,
    left: 4
  }, {
    id: 4,
    name: 'Pistacja',
    color: '#D1FAE5',
    cat: 'Orzechowe',
    full: 9,
    left: 1
  }, {
    id: 5,
    name: 'Słony karmel',
    color: '#FCD34D',
    cat: 'Specjalne',
    full: 12,
    left: 0
  }, {
    id: 6,
    name: 'Mango sorbet',
    color: '#6EE7B7',
    cat: 'Sorbety',
    full: 11,
    left: 2
  }, {
    id: 7,
    name: 'Tiramisu',
    color: '#C4B5FD',
    cat: 'Premium',
    full: 7,
    left: 1
  }, {
    id: 8,
    name: 'Dyniowe',
    color: '#FDE68A',
    cat: 'Sezonowe',
    full: 5,
    left: 0
  }];
  const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'];
  const tint = (bg, fg, bd) => ({
    background: bg,
    color: fg,
    borderColor: bd
  });
  function ProductionModal({
    flavor,
    onClose,
    onSave
  }) {
    const [qty, setQty] = React.useState(1);
    const [type, setType] = React.useState('full');
    const [w, setW] = React.useState('');
    if (!flavor) return null;
    const light = LIGHT.includes(flavor.color);
    const capL = {
      fontSize: 12,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '.05em',
      color: 'hsl(var(--muted-foreground))'
    };
    const big = {
      width: 64,
      height: 64,
      borderRadius: 12,
      border: '2px solid hsl(var(--input))'
    };
    const save = close => {
      onSave({
        flavor,
        qty,
        type,
        weight: type === 'full' ? qty * 4000 : Number(w) || 0
      }, close);
      setQty(1);
      setW('');
      setType(close ? 'full' : type === 'full' ? 'leftover' : 'full');
    };
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "ldw-overlay",
      onClick: onClose
    }), /*#__PURE__*/React.createElement("div", {
      role: "dialog",
      className: "ldw-dialog",
      style: {
        maxWidth: 520,
        padding: 0,
        gap: 0,
        overflow: 'hidden',
        maxHeight: '90vh',
        overflowY: 'auto'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '24px 24px 32px',
        background: flavor.color
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 64,
        height: 64,
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 40,
      color: light ? '#000' : '#fff'
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
      style: {
        fontSize: 24,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '.025em',
        color: light ? '#000' : '#fff'
      }
    }, flavor.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        marginTop: 4,
        color: light ? 'hsl(var(--brand-black) / .7)' : 'rgb(255 255 255 / .7)'
      }
    }, "sobota, 5 grudnia 2026")))), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 32,
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: capL
    }, "Typ partii"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12
      }
    }, [['full', 'Pełna'], ['leftover', 'Resztka']].map(([k, l]) => /*#__PURE__*/React.createElement(Button, {
      key: k,
      variant: type === k ? 'default' : 'outline',
      style: {
        height: 64,
        fontSize: 18,
        fontWeight: 900,
        border: '2px solid ' + (type === k ? '#000' : 'hsl(var(--input))')
      },
      onClick: () => setType(k)
    }, l)))), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        ...capL,
        marginBottom: 16
      }
    }, "Ilo\u015B\u0107 kuwet"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: big,
      disabled: qty <= 1,
      onClick: () => setQty(qty - 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Minus",
        size: 32
      })
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 128,
        height: 96,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'hsl(var(--muted))',
        borderRadius: 12
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 48,
        fontWeight: 900
      }
    }, qty)), /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: big,
      onClick: () => setQty(qty + 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Plus",
        size: 32
      })
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'center',
        gap: 12,
        marginTop: 12
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      style: {
        padding: '8px 24px'
      },
      onClick: () => setQty(qty + 5)
    }, "+5"), /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      style: {
        padding: '8px 24px'
      },
      onClick: () => setQty(qty + 10)
    }, "+10"))), type === 'full' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: capL
    }, "Waga netto \u0142\u0105czna"), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 56,
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        background: 'hsl(var(--muted))',
        borderRadius: 12,
        fontSize: 18,
        fontWeight: 700
      }
    }, qty * 4000, " g")) : /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: capL
    }, "Waga netto \u0142\u0105czna (g) *"), /*#__PURE__*/React.createElement(Input, {
      size: "xl",
      style: {
        paddingLeft: 16
      },
      type: "number",
      placeholder: "np. 3500",
      value: w,
      onChange: e => setW(e.target.value)
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: capL
    }, "Notatka (opcjonalnie)"), /*#__PURE__*/React.createElement(Textarea, {
      rows: 2,
      placeholder: "Dodatkowe informacje...",
      style: {
        borderWidth: 2,
        borderRadius: 12,
        resize: 'none'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "lg",
      style: {
        height: 56,
        border: '2px solid hsl(var(--input))'
      },
      onClick: () => save(false)
    }, "Zapisz i dodaj kolejn\u0105"), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      style: {
        height: 56
      },
      onClick: () => save(true)
    }, "Zapisz i zamknij"))), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "ldw-dialog__close",
      onClick: onClose,
      "aria-label": "Zamknij"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "X",
      size: 16
    }))));
  }
  function TodayProduction({
    batches
  }) {
    const title = /*#__PURE__*/React.createElement(CardTitle, {
      icon: "Package"
    }, "Dzi\u015B Wyprodukowano", batches.length > 0 && /*#__PURE__*/React.createElement(Badge, {
      variant: "secondary",
      style: {
        marginLeft: 8,
        textTransform: 'none',
        letterSpacing: 0
      }
    }, batches.length, " ", batches.length === 1 ? 'partia' : 'partii'));
    if (!batches.length) return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        borderStyle: 'dashed'
      }
    }, /*#__PURE__*/React.createElement(CardHeader, null, title), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("p", {
      style: {
        color: 'hsl(var(--muted-foreground))',
        textAlign: 'center',
        padding: '32px 0'
      }
    }, "Brak zarejestrowanych partii. Kliknij smak aby rozpocz\u0105\u0107.")));
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, null, title), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, batches.map(b => /*#__PURE__*/React.createElement("div", {
      key: b.id,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: 16,
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        background: 'hsl(var(--card))'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 48,
        height: 48,
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        background: b.flavor.color
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 18,
        fontWeight: 900,
        color: '#000'
      }
    }, b.qty)), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700
      }
    }, b.flavor.name), /*#__PURE__*/React.createElement(Badge, {
      style: tint('var(--status-amber-100)', 'var(--status-amber-800)', 'var(--status-amber-300)')
    }, "DOJRZEWANIE"), b.type === 'leftover' ? /*#__PURE__*/React.createElement(Badge, {
      style: tint('#DBEAFE', '#1E40AF', '#93C5FD')
    }, "RESZTKA (", b.weight, "g)") : /*#__PURE__*/React.createElement(Badge, {
      style: tint('#D1FAE5', '#065F46', '#6EE7B7')
    }, "PE\u0141NA"), /*#__PURE__*/React.createElement(Badge, {
      style: tint('#D1FAE5', '#065F46', '#6EE7B7')
    }, "\u2713 MRO\u0179NIA OK")), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, b.no, " \u2022 ", b.time)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 24,
        fontWeight: 900
      }
    }, b.qty), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "szt."), /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "icon",
      style: {
        width: 32,
        height: 32,
        color: 'hsl(var(--muted-foreground))'
      },
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Pencil",
        size: 16
      })
    })))))));
  }
  function FreezerDashboard() {
    const [q, setQ] = React.useState('');
    const [cat, setCat] = React.useState('all');
    const rows = FLAVORS.filter(f => f.name.toLowerCase().includes(q.toLowerCase()) && (cat === 'all' || f.cat === cat));
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    const n = (v, c) => /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 20,
        fontWeight: 900,
        color: c
      }
    }, v);
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, null, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "Snowflake"
    }, "Stan Mro\u017Ani Centralnej")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        flex: '1 1 260px'
      }
    }, /*#__PURE__*/React.createElement(Input, {
      icon: "Search",
      size: "lg",
      style: {
        borderWidth: 2,
        borderRadius: 12
      },
      placeholder: "Szukaj smaku...",
      value: q,
      onChange: e => setQ(e.target.value)
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 192
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: cat,
      onChange: e => setCat(e.target.value),
      style: {
        height: 48,
        borderWidth: 2,
        borderRadius: 12
      },
      options: [{
        value: 'all',
        label: 'Wszystkie'
      }, ...[...new Set(FLAVORS.map(f => f.cat))].sort().map(c => ({
        value: c,
        label: c
      }))]
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      columns: [{
        key: 'name',
        label: th('Smak'),
        render: r => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 32,
            height: 32,
            borderRadius: 8,
            flexShrink: 0,
            background: r.color
          }
        }), /*#__PURE__*/React.createElement("span", {
          style: {
            fontWeight: 700
          }
        }, r.name), /*#__PURE__*/React.createElement(Badge, {
          variant: "outline"
        }, r.cat))
      }, {
        key: 'full',
        label: th('Pełna'),
        align: 'center',
        render: r => n(r.full)
      }, {
        key: 'left',
        label: th('Resztka'),
        align: 'center',
        render: r => n(r.left)
      }, {
        key: 'sum',
        label: th('Razem'),
        align: 'center',
        render: r => n(r.full + r.left, 'hsl(var(--primary))')
      }],
      rows: rows
    })))));
  }
  function ProductionDashboard({
    onLogout
  }) {
    const [tab, setTab] = React.useState('zasilenie');
    const [q, setQ] = React.useState('');
    const [sel, setSel] = React.useState(null);
    const [batches, setBatches] = React.useState([{
      id: 0,
      flavor: FLAVORS[0],
      qty: 6,
      type: 'full',
      weight: 24000,
      no: 'P-20261205-01',
      time: '07:40'
    }]);
    const [toast, showToast] = useKitToast();
    const list = FLAVORS.filter(f => f.name.toLowerCase().includes(q.toLowerCase()));
    const onSave = (b, close) => {
      setBatches(x => [...x, {
        id: Date.now(),
        flavor: b.flavor,
        qty: b.qty,
        type: b.type,
        weight: b.weight,
        no: 'P-20261205-0' + (x.length + 1),
        time: '10:1' + x.length
      }]);
      showToast({
        title: 'Zarejestrowano ' + b.qty + ' szt. ' + (b.type === 'full' ? 'PEŁNA' : 'RESZTKA') + ' — ' + b.flavor.name,
        description: 'Waga netto: ' + b.weight + ' g · Zapisano w Mroźni Centralnej'
      });
      if (close) setSel(null);
    };
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: "PRODUKCJA",
      userName: "Piotr Zieli\u0144ski",
      onLogout: onLogout
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      size: "lg",
      title: "Produkcja",
      description: "Rejestruj wyprodukowane partie lod\xF3w, przegl\u0105daj stan mro\u017Ani, histori\u0119 produkcji i zarz\u0105dzaj smakami. Wybierz smak, aby doda\u0107 now\u0105 parti\u0119."
    }), /*#__PURE__*/React.createElement(Tabs, {
      variant: "bold",
      fullWidth: true,
      value: tab,
      onValueChange: setTab,
      tabs: [{
        value: 'zasilenie',
        label: 'Zasilenie',
        icon: 'Plus'
      }, {
        value: 'mroznia',
        label: 'Mroźnia',
        icon: 'Snowflake'
      }, {
        value: 'historia',
        label: 'Historia',
        icon: 'History'
      }, {
        value: 'smaki',
        label: 'Smaki',
        icon: 'IceCream'
      }]
    }, t => /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 8
      }
    }, t === 'zasilenie' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, /*#__PURE__*/React.createElement(Input, {
      size: "xl",
      icon: "Search",
      placeholder: "Znajd\u017A smak...",
      value: q,
      onChange: e => setQ(e.target.value)
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: 16
      }
    }, list.map(f => /*#__PURE__*/React.createElement(FlavorTile, {
      key: f.id,
      name: f.name,
      color: f.color,
      onClick: () => setSel(f)
    }))), list.length === 0 && /*#__PURE__*/React.createElement("p", {
      style: {
        textAlign: 'center',
        padding: '48px 0',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 18
      }
    }, "Nie znaleziono smaku \"", q, "\""), /*#__PURE__*/React.createElement(TodayProduction, {
      batches: batches
    })) : t === 'mroznia' ? /*#__PURE__*/React.createElement(FreezerDashboard, null) : /*#__PURE__*/React.createElement(NotRecreated, {
      name: t === 'historia' ? 'Historia' : 'Smaki'
    })))), /*#__PURE__*/React.createElement(ProductionModal, {
      flavor: sel,
      onClose: () => setSel(null),
      onSave: onSave
    }), toast);
  }
  window.ProductionDashboard = ProductionDashboard;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Production.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/ProductionV2.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Card,
    CardHeader,
    CardContent,
    Badge,
    Button,
    Icon,
    Input,
    Textarea,
    Table,
    Switch,
    Select,
    Label
  } = window.LodowatoDesignSystem_3fea07;
  const FLAVORS = [{
    id: 1,
    name: 'Śmietanka',
    color: '#FEF3C7',
    cat: 'Klasyczne',
    stock: 24,
    demand: 12,
    price: 95,
    b2b: true
  }, {
    id: 2,
    name: 'Truskawka',
    color: '#FECACA',
    cat: 'Owocowe',
    stock: 18,
    demand: 8,
    price: 98,
    b2b: true
  }, {
    id: 3,
    name: 'Czekolada',
    color: '#92400E',
    cat: 'Czekoladowe',
    stock: 15,
    demand: 6,
    price: 110,
    b2b: true
  }, {
    id: 4,
    name: 'Pistacja',
    color: '#D1FAE5',
    cat: 'Orzechowe',
    stock: 9,
    demand: 14,
    price: 140,
    b2b: true
  }, {
    id: 5,
    name: 'Słony karmel',
    color: '#FCD34D',
    cat: 'Specjalne',
    stock: 12,
    demand: 4,
    price: 125,
    b2b: true
  }, {
    id: 6,
    name: 'Mango sorbet',
    color: '#6EE7B7',
    cat: 'Sorbety',
    stock: 11,
    demand: 6,
    price: 92,
    b2b: true
  }, {
    id: 7,
    name: 'Tiramisu',
    color: '#C4B5FD',
    cat: 'Premium',
    stock: 4,
    demand: 7,
    price: 135,
    b2b: false
  }, {
    id: 8,
    name: 'Dyniowe',
    color: '#FDE68A',
    cat: 'Sezonowe',
    stock: 5,
    demand: 2,
    price: 105,
    b2b: true
  }, {
    id: 9,
    name: 'Wanilia',
    color: '#FEF3C7',
    cat: 'Klasyczne',
    stock: 16,
    demand: 6,
    price: 99,
    b2b: true
  }];
  const HISTORY = [['Dziś', [['Śmietanka', 6, 'full', '07:40', 'P-1205-01'], ['Pistacja', 6, 'full', '09:15', 'P-1205-02'], ['Tiramisu', 4, 'full', '09:30', 'P-1205-03']]], ['Wczoraj', [['Śmietanka', 10, 'full', '07:20', 'P-1204-01'], ['Słony karmel', 5, 'full', '08:50', 'P-1204-02'], ['Czekolada', 1, 'leftover', '11:05', 'P-1204-03', 2600], ['Mango sorbet', 4, 'full', '13:30', 'P-1204-04']]], ['czw., 3 gru', [['Wanilia', 8, 'full', '07:15', 'P-1203-01'], ['Truskawka', 6, 'full', '09:00', 'P-1203-02'], ['Wanilia', 8, 'full', '10:40', 'P-1203-03']]], ['śr., 2 gru', [['Czekolada', 12, 'full', '07:30', 'P-1202-01'], ['Mango sorbet', 11, 'full', '10:10', 'P-1202-02'], ['Pistacja', 1, 'leftover', '12:45', 'P-1202-03', 1900]]]];
  const CATS = ['Klasyczne', 'Owocowe', 'Czekoladowe', 'Orzechowe', 'Specjalne', 'Sorbety', 'Premium', 'Sezonowe'];
  const CAT_COLOR = {
    Klasyczne: '#FEF3C7',
    Owocowe: '#FECACA',
    Czekoladowe: '#92400E',
    Orzechowe: '#D1FAE5',
    Specjalne: '#FCD34D',
    Sorbety: '#6EE7B7',
    Premium: '#C4B5FD',
    Sezonowe: '#FDE68A'
  };
  const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5', '#FCD34D', '#6EE7B7', '#C4B5FD'];
  const low = f => f.stock < f.demand;
  function Tile({
    f,
    selected,
    onClick
  }) {
    const light = LIGHT.includes(f.color);
    const fg = light ? '#000' : '#fff';
    return /*#__PURE__*/React.createElement("div", {
      role: "button",
      tabIndex: 0,
      onClick: onClick,
      className: "ldw-flavor",
      style: {
        background: f.color,
        minHeight: 128,
        padding: 16,
        gap: 8,
        position: 'relative',
        borderColor: selected ? '#000' : undefined,
        boxShadow: selected ? '0 0 0 2px #000' : undefined
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        position: 'absolute',
        top: 10,
        right: 10,
        padding: '2px 8px',
        borderRadius: 9999,
        fontSize: 11,
        fontWeight: 700,
        background: low(f) ? 'hsl(var(--brand-red))' : light ? 'rgb(255 255 255 / .7)' : 'rgb(0 0 0 / .25)',
        color: low(f) ? '#fff' : fg
      }
    }, f.stock, " szt"), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 48,
        height: 48,
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 26,
      color: fg
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 15,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '.025em',
        textAlign: 'center',
        color: fg
      }
    }, f.name));
  }
  function Stepper({
    value,
    set
  }) {
    const b = {
      width: 56,
      height: 56,
      borderRadius: 12,
      border: '2px solid hsl(var(--input))'
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: b,
      disabled: value <= 1,
      onClick: () => set(value - 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Minus",
        size: 24
      })
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        height: 72,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'hsl(var(--muted))',
        borderRadius: 12
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: numS(40)
    }, value)), /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      size: "icon",
      style: b,
      onClick: () => set(value + 1),
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "Plus",
        size: 24
      })
    }));
  }
  function RegisterPanel({
    f,
    onClose,
    onSave
  }) {
    const [qty, setQty] = React.useState(Math.max(1, f.demand - f.stock));
    const [type, setType] = React.useState('full');
    const [w, setW] = React.useState('');
    const light = LIGHT.includes(f.color);
    const fg = light ? '#000' : '#fff';
    return /*#__PURE__*/React.createElement(Card, {
      style: {
        border: '2px solid #000',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        background: f.color,
        padding: 20,
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 48,
        height: 48,
        borderRadius: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 28,
      color: fg
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 20,
        fontWeight: 900,
        textTransform: 'uppercase',
        color: fg
      }
    }, f.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: light ? 'hsl(var(--brand-black) / .7)' : 'rgb(255 255 255 / .75)'
      }
    }, "Stan ", f.stock, " \xB7 zam\xF3wione ", f.demand)), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: onClose,
      style: {
        all: 'unset',
        cursor: 'pointer',
        color: fg,
        display: 'flex'
      },
      "aria-label": "Zamknij"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "X",
      size: 20
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 18
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 8
      }
    }, [['full', 'Pełna'], ['leftover', 'Resztka']].map(([k, l]) => /*#__PURE__*/React.createElement(Button, {
      key: k,
      variant: type === k ? 'default' : 'outline',
      style: {
        height: 52,
        fontWeight: 900,
        border: '2px solid ' + (type === k ? '#000' : 'hsl(var(--input))')
      },
      onClick: () => setType(k)
    }, l))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: capS
    }, "Ilo\u015B\u0107 kuwet"), /*#__PURE__*/React.createElement(Stepper, {
      value: qty,
      set: setQty
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, [5, 10].map(n => /*#__PURE__*/React.createElement(Button, {
      key: n,
      variant: "secondary",
      size: "sm",
      style: {
        flex: 1
      },
      onClick: () => setQty(qty + n)
    }, "+", n)))), type === 'full' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 14px',
        background: 'hsl(var(--muted))',
        borderRadius: 12
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: capS
    }, "Waga netto"), /*#__PURE__*/React.createElement("span", {
      style: numS(16)
    }, qty * 4000, " g")) : /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement("span", {
      style: capS
    }, "Waga netto \u0142\u0105czna (g)"), /*#__PURE__*/React.createElement(Input, {
      size: "lg",
      type: "number",
      placeholder: "np. 3500",
      value: w,
      onChange: e => setW(e.target.value)
    })), /*#__PURE__*/React.createElement(Textarea, {
      rows: 2,
      placeholder: "Notatka (opcjonalnie)",
      style: {
        borderRadius: 12,
        resize: 'none'
      }
    }), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      style: {
        height: 56
      },
      icon: "Check",
      onClick: () => onSave({
        f,
        qty,
        type,
        weight: type === 'full' ? qty * 4000 : Number(w) || 0
      })
    }, "Zapisz parti\u0119")));
  }
  function TodayList({
    batches
  }) {
    const total = batches.reduce((s, b) => s + b.qty, 0);
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Package",
      right: /*#__PURE__*/React.createElement("span", {
        style: numS(18)
      }, total, " ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11,
          color: 'hsl(var(--muted-foreground))'
        }
      }, "szt"))
    }, "Dzi\u015B wyprodukowano")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column'
      }
    }, batches.length === 0 && /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))',
        textAlign: 'center',
        padding: '16px 0'
      }
    }, "Brak partii. Wybierz smak, aby zacz\u0105\u0107."), batches.slice().reverse().map((b, i) => /*#__PURE__*/React.createElement("div", {
      key: b.id,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 0',
        borderTop: i ? '1px solid hsl(var(--border))' : 'none'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 36,
        height: 36,
        borderRadius: 8,
        background: b.f.color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...numS(14),
        color: LIGHT.includes(b.f.color) ? '#000' : '#fff'
      }
    }, b.qty), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, b.f.name), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, b.no, " \xB7 ", b.time, " \xB7 ", b.type === 'full' ? 'pełna' : 'resztka ' + b.weight + ' g')), /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-amber-100)',
        color: 'var(--status-amber-800)',
        fontSize: 10
      },
      icon: "Clock"
    }, "Dojrzewa"))))));
  }
  function FlavorsView({
    flavors,
    setFlavors,
    toast
  }) {
    const [name, setName] = React.useState('');
    const [cat, setCat] = React.useState('Klasyczne');
    const [price, setPrice] = React.useState('');
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    const add = () => {
      setFlavors(x => [...x, {
        id: Date.now(),
        name,
        color: CAT_COLOR[cat],
        cat,
        stock: 0,
        demand: 0,
        price: Number(price) || 0,
        b2b: false
      }]);
      toast({
        title: 'Dodano smak',
        description: name + ' · ' + cat
      });
      setName('');
      setPrice('');
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 24,
        alignItems: 'flex-start'
      }
    }, /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        flex: '999 1 520px',
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "IceCream",
      right: /*#__PURE__*/React.createElement(Badge, {
        variant: "secondary"
      }, flavors.length, " smak\xF3w")
    }, "Katalog smak\xF3w")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      columns: [{
        key: 'n',
        label: th('Smak'),
        render: r => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 28,
            height: 28,
            borderRadius: 8,
            background: r.color
          }
        }), /*#__PURE__*/React.createElement("b", null, r.name))
      }, {
        key: 'c',
        label: th('Kategoria'),
        render: r => /*#__PURE__*/React.createElement(Badge, {
          variant: "outline",
          style: {
            whiteSpace: 'nowrap'
          }
        }, r.cat)
      }, {
        key: 'p',
        label: th('Cena / kuw.'),
        align: 'right',
        render: r => /*#__PURE__*/React.createElement("span", {
          style: numS(15)
        }, r.price, " z\u0142")
      }, {
        key: 's',
        label: th('Stan'),
        align: 'right',
        render: r => /*#__PURE__*/React.createElement("span", {
          style: numS(15)
        }, r.stock)
      }, {
        key: 'b',
        label: th('B2B'),
        align: 'center',
        render: r => /*#__PURE__*/React.createElement(Switch, {
          checked: r.b2b,
          onCheckedChange: v => setFlavors(x => x.map(f => f.id === r.id ? {
            ...f,
            b2b: v
          } : f))
        })
      }],
      rows: flavors
    })))), /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        flex: '1 1 280px',
        position: 'sticky',
        top: 16
      }
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Plus"
    }, "Nowy smak")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true
    }, "Nazwa"), /*#__PURE__*/React.createElement(Input, {
      placeholder: "np. Malina z bazyli\u0105",
      value: name,
      onChange: e => setName(e.target.value)
    })), /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true
    }, "Kategoria"), /*#__PURE__*/React.createElement(Select, {
      value: cat,
      onChange: e => setCat(e.target.value),
      options: CATS
    })), /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true
    }, "Cena B2B (z\u0142 / kuweta)"), /*#__PURE__*/React.createElement(Input, {
      type: "number",
      placeholder: "0",
      value: price,
      onChange: e => setPrice(e.target.value)
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: 12,
        borderRadius: 12,
        background: CAT_COLOR[cat]
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "IceCream",
      size: 20,
      color: LIGHT.includes(CAT_COLOR[cat]) ? '#000' : '#fff'
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 14,
        color: LIGHT.includes(CAT_COLOR[cat]) ? '#000' : '#fff'
      }
    }, name || 'Podgląd kafelka')), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      disabled: !name.trim(),
      onClick: add
    }, "Dodaj smak")))));
  }
  function HistoryView({
    flavors
  }) {
    const [f, setF] = React.useState('');
    const col = n => (flavors.find(x => x.name === n) || {}).color || '#eee';
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 240
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: f,
      onChange: e => setF(e.target.value),
      options: [{
        value: '',
        label: 'Wszystkie smaki'
      }, ...flavors.map(x => ({
        value: x.name,
        label: x.name
      }))]
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Ostatnie 4 dni produkcyjne")), HISTORY.map(([day, rows]) => {
      const list = rows.filter(r => !f || r[0] === f);
      if (!list.length) return null;
      const sum = list.reduce((s, r) => s + r[1], 0);
      return /*#__PURE__*/React.createElement(Card, {
        key: day,
        variant: "strong"
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          padding: '16px 20px'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 8
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontWeight: 900,
          textTransform: 'uppercase',
          fontSize: 14,
          letterSpacing: '.05em'
        }
      }, day), /*#__PURE__*/React.createElement("span", {
        style: numS(16)
      }, sum, " ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11,
          color: 'hsl(var(--muted-foreground))'
        }
      }, "kuwet"))), list.map((r, i) => /*#__PURE__*/React.createElement("div", {
        key: r[4],
        style: {
          display: 'grid',
          gridTemplateColumns: '36px minmax(0,1fr) auto auto',
          gap: 12,
          alignItems: 'center',
          padding: '8px 0',
          borderTop: '1px solid hsl(var(--border))'
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 32,
          height: 32,
          borderRadius: 8,
          background: col(r[0]),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...numS(13),
          color: LIGHT.includes(col(r[0])) ? '#000' : '#fff'
        }
      }, r[1]), /*#__PURE__*/React.createElement("div", {
        style: {
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 700,
          fontSize: 14
        }
      }, r[0]), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))'
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: 'ui-monospace, monospace'
        }
      }, r[4]), " \xB7 ", r[3])), r[2] === 'full' ? /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: '#D1FAE5',
          color: '#065F46'
        }
      }, "PE\u0141NA") : /*#__PURE__*/React.createElement(Badge, {
        style: {
          background: '#DBEAFE',
          color: '#1E40AF'
        }
      }, "RESZTKA ", r[5], " g"), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 13,
          color: 'hsl(var(--muted-foreground))',
          width: 72,
          textAlign: 'right'
        }
      }, r[2] === 'full' ? (r[1] * 4).toLocaleString('pl-PL') + ' kg' : '')))));
    }));
  }
  function ProductionV2() {
    const [active, setActive] = React.useState('feed');
    const [flavors, setFlavors] = React.useState(FLAVORS);
    const [sel, setSel] = React.useState(null);
    const [cat, setCat] = React.useState(null);
    const [q, setQ] = React.useState('');
    const [batches, setBatches] = React.useState([{
      id: 0,
      f: FLAVORS[0],
      qty: 6,
      type: 'full',
      weight: 24000,
      no: 'P-1205-01',
      time: '07:40'
    }]);
    const [toast, showToast] = useKitToast();
    const suggested = flavors.filter(low);
    const groups = [{
      group: 'Produkcja',
      items: [{
        value: 'feed',
        label: 'Zasilenie',
        icon: 'Plus'
      }, {
        value: 'freezer',
        label: 'Mroźnia',
        icon: 'Snowflake'
      }]
    }, {
      group: 'Katalog',
      items: [{
        value: 'flavors',
        label: 'Smaki',
        icon: 'IceCream'
      }]
    }, {
      group: 'Historia',
      items: [{
        value: 'history',
        label: 'Historia partii',
        icon: 'History'
      }]
    }];
    const cats = [...new Set(flavors.map(f => f.cat))];
    const list = flavors.filter(f => (!cat || f.cat === cat) && f.name.toLowerCase().includes(q.toLowerCase()));
    const save = b => {
      setBatches(x => [...x, {
        id: Date.now(),
        f: b.f,
        qty: b.qty,
        type: b.type,
        weight: b.weight,
        no: 'P-1205-0' + (x.length + 1),
        time: '10:' + String(10 + x.length * 7).padStart(2, '0')
      }]);
      setFlavors(x => x.map(f => f.id === b.f.id ? {
        ...f,
        stock: f.stock + b.qty
      } : f));
      showToast({
        title: 'Zarejestrowano ' + b.qty + ' szt. ' + (b.type === 'full' ? 'PEŁNA' : 'RESZTKA') + ' — ' + b.f.name,
        description: 'Waga netto: ' + b.weight + ' g · Zapisano w Mroźni Centralnej'
      });
      setSel(null);
    };
    const selF = sel && flavors.find(f => f.id === sel);
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    const label = groups.flatMap(g => g.items).find(i => i.value === active).label;
    return /*#__PURE__*/React.createElement(SidebarShell, {
      role: "PRODUKCJA",
      userName: "Piotr Zieli\u0144ski",
      groups: groups,
      active: active,
      onNav: setActive
    }, active === 'feed' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Zasilenie",
      description: 'sobota, 5 grudnia · ' + batches.reduce((s, b) => s + b.qty, 0) + ' kuwet wyprodukowano dziś · ' + suggested.length + ' smaki poniżej zamówień'
    }), suggested.length > 0 && /*#__PURE__*/React.createElement(Card, {
      style: {
        border: '2px solid #000'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        fontWeight: 700,
        fontSize: 14,
        textTransform: 'uppercase',
        letterSpacing: '.05em'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Sparkles",
      size: 18
    }), "Do produkcji"), suggested.map(f => /*#__PURE__*/React.createElement("button", {
      key: f.id,
      type: "button",
      onClick: () => setSel(f.id),
      style: {
        all: 'unset',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        borderRadius: 10,
        border: '2px solid hsl(var(--border))',
        background: '#fff',
        fontSize: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 14,
        height: 14,
        borderRadius: 9999,
        background: f.color,
        border: '1px solid hsl(var(--border))'
      }
    }), /*#__PURE__*/React.createElement("b", null, f.name), /*#__PURE__*/React.createElement("span", {
      style: {
        color: 'hsl(var(--brand-red))',
        fontWeight: 700
      }
    }, "brakuje ", f.demand - f.stock))))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 360px',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement(Input, {
      size: "xl",
      icon: "Search",
      placeholder: "Znajd\u017A smak...",
      value: q,
      onChange: e => setQ(e.target.value)
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement(Button, {
      size: "sm",
      variant: cat === null ? 'default' : 'outline',
      onClick: () => setCat(null)
    }, "Wszystkie"), cats.map(c => /*#__PURE__*/React.createElement(Button, {
      key: c,
      size: "sm",
      variant: cat === c ? 'default' : 'outline',
      onClick: () => setCat(c)
    }, c))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: 12
      }
    }, list.map(f => /*#__PURE__*/React.createElement(Tile, {
      key: f.id,
      f: f,
      selected: sel === f.id,
      onClick: () => setSel(f.id)
    })))), /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'sticky',
        top: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, selF ? /*#__PURE__*/React.createElement(RegisterPanel, {
      key: selF.id,
      f: selF,
      onClose: () => setSel(null),
      onSave: save
    }) : /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px dashed hsl(var(--border))',
        padding: 24,
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "MousePointerClick",
      size: 28
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        marginTop: 8
      }
    }, "Wybierz smak, aby zarejestrowa\u0107 parti\u0119.")), /*#__PURE__*/React.createElement(TodayList, {
      batches: batches
    })))), active === 'freezer' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Mro\u017Ania",
      description: "Stan mro\u017Ani centralnej wzgl\u0119dem zam\xF3wie\u0144 B2B i POS."
    }), /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardContent, {
      style: {
        paddingTop: 24
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      columns: [{
        key: 'name',
        label: th('Smak'),
        render: r => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 28,
            height: 28,
            borderRadius: 8,
            background: r.color
          }
        }), /*#__PURE__*/React.createElement("b", null, r.name), /*#__PURE__*/React.createElement(Badge, {
          variant: "outline"
        }, r.cat))
      }, {
        key: 'stock',
        label: th('Stan'),
        align: 'center',
        render: r => /*#__PURE__*/React.createElement("span", {
          style: numS(18)
        }, r.stock)
      }, {
        key: 'demand',
        label: th('Zamówione'),
        align: 'center',
        render: r => /*#__PURE__*/React.createElement("span", {
          style: numS(18)
        }, r.demand)
      }, {
        key: 'gap',
        label: th('Bilans'),
        align: 'center',
        render: r => /*#__PURE__*/React.createElement("span", {
          style: {
            ...numS(18),
            color: low(r) ? 'hsl(var(--brand-red))' : '#059669'
          }
        }, r.stock - r.demand > 0 ? '+' : '', r.stock - r.demand)
      }, {
        key: 'act',
        label: '',
        align: 'right',
        render: r => low(r) ? /*#__PURE__*/React.createElement(Button, {
          size: "sm",
          variant: "outline",
          icon: "Plus",
          onClick: () => {
            setActive('feed');
            setSel(r.id);
          }
        }, "Produkuj") : null
      }],
      rows: flavors
    }))))), active === 'flavors' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Smaki",
      description: "Katalog smak\xF3w, ceny B2B i widoczno\u015B\u0107 w katalogu dla klient\xF3w."
    }), /*#__PURE__*/React.createElement(FlavorsView, {
      flavors: flavors,
      setFlavors: setFlavors,
      toast: showToast
    })), active === 'history' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Historia partii",
      description: "Wszystkie zarejestrowane partie, dzie\u0144 po dniu."
    }), /*#__PURE__*/React.createElement(HistoryView, {
      flavors: flavors
    })), toast);
  }
  window.ProductionV2 = ProductionV2;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/ProductionV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/ShellV2.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    AppHeader,
    Card,
    Badge,
    Button,
    Icon
  } = window.LodowatoDesignSystem_3fea07;
  const capS = {
    fontSize: 10,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '.05em',
    color: 'hsl(var(--muted-foreground))'
  };
  const numS = s => ({
    fontWeight: 900,
    fontVariantNumeric: 'tabular-nums',
    fontSize: s
  });
  const TONE_V2 = {
    amber: ['var(--status-amber-100)', 'var(--status-amber-700)'],
    red: ['hsl(var(--brand-red) / .1)', 'hsl(var(--brand-red))'],
    blue: ['var(--status-blue-100)', 'var(--status-blue-700)'],
    peach: ['hsl(var(--brand-peach))', '#000'],
    green: ['#D1FAE5', '#047857']
  };
  function NavItemV2({
    icon,
    label,
    count,
    on,
    onClick
  }) {
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: onClick,
      style: {
        all: 'unset',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        height: 40,
        padding: '0 12px',
        borderRadius: 10,
        cursor: 'pointer',
        fontSize: 14,
        fontWeight: on ? 700 : 500,
        fontFamily: 'var(--font-sans)',
        background: on ? '#000' : 'transparent',
        color: on ? '#fff' : '#000',
        transition: 'background 150ms'
      },
      onMouseEnter: e => {
        if (!on) e.currentTarget.style.background = 'hsl(var(--brand-peach) / .35)';
      },
      onMouseLeave: e => {
        if (!on) e.currentTarget.style.background = 'transparent';
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: 16,
      strokeWidth: on ? 2.5 : 2
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        minWidth: 0,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, label), count ? /*#__PURE__*/React.createElement("span", {
      style: {
        minWidth: 20,
        height: 20,
        padding: '0 6px',
        borderRadius: 9999,
        fontSize: 11,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: on ? 'hsl(var(--brand-peach))' : 'var(--status-amber-100)',
        color: on ? '#000' : 'var(--status-amber-800)'
      }
    }, count) : null);
  }

  /* groups: [{ group, items: [{ value, label, icon, count }] }] */
  function SidebarShell({
    role,
    userName,
    groups,
    active,
    onNav,
    children
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        minHeight: '100vh',
        background: 'hsl(var(--content))'
      }
    }, /*#__PURE__*/React.createElement(AppHeader, {
      role: role,
      userName: userName
    }), /*#__PURE__*/React.createElement("main", {
      style: {
        maxWidth: 1400,
        margin: '0 auto',
        padding: '32px 16px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '232px minmax(0, 1fr)',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement("nav", {
      style: {
        position: 'sticky',
        top: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        padding: 12,
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        background: '#fff'
      }
    }, groups.map(g => /*#__PURE__*/React.createElement("div", {
      key: g.group,
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        ...capS,
        padding: '0 12px 6px'
      }
    }, g.group), g.items.map(it => /*#__PURE__*/React.createElement(NavItemV2, _extends({
      key: it.value
    }, it, {
      on: active === it.value,
      onClick: () => onNav(it.value)
    })))))), /*#__PURE__*/React.createElement("div", {
      style: {
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }
    }, children))));
  }

  /* items: [{ id, tone, icon, title, sub, action, onAction }] */
  function TaskCard({
    title = 'Do zrobienia dziś',
    icon = 'ListTodo',
    items,
    onDone,
    emptyText = 'Wszystko zrobione. Nic nie czeka.'
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      style: {
        border: '2px solid #000'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '20px 24px 8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("h3", {
      className: "ldw-card__title"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: 20
    }), title), /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: '#000',
        color: '#fff'
      }
    }, items.length)), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '4px 12px 12px'
      }
    }, items.length === 0 && /*#__PURE__*/React.createElement("p", {
      style: {
        padding: '24px 12px',
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14
      }
    }, emptyText), items.map((a, i) => {
      const [bg, fg] = TONE_V2[a.tone] || TONE_V2.peach;
      return /*#__PURE__*/React.createElement("div", {
        key: a.id,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          borderTop: i ? '1px solid hsl(var(--border))' : 'none'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          width: 40,
          height: 40,
          borderRadius: 12,
          background: bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }
      }, /*#__PURE__*/React.createElement(Icon, {
        name: a.icon,
        size: 20,
        color: fg
      })), /*#__PURE__*/React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 700,
          fontSize: 14
        }
      }, a.title), a.sub && /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))'
        }
      }, a.sub)), a.action && /*#__PURE__*/React.createElement(Button, {
        size: "sm",
        variant: "outline",
        onClick: a.onAction
      }, a.action), onDone && /*#__PURE__*/React.createElement(Button, {
        size: "icon",
        variant: "ghost",
        style: {
          width: 32,
          height: 32,
          color: 'hsl(var(--muted-foreground))'
        },
        title: "Oznacz jako zrobione",
        onClick: () => onDone(a.id),
        icon: /*#__PURE__*/React.createElement(Icon, {
          name: "Check",
          size: 16
        })
      }));
    })));
  }
  function StatTile({
    label,
    value,
    unit,
    tone,
    icon
  }) {
    const t = tone ? TONE_V2[tone] : null;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        background: '#fff',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6
      }
    }, icon && /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: 14,
      color: t ? t[1] : 'hsl(var(--muted-foreground))'
    }), /*#__PURE__*/React.createElement("span", {
      style: capS
    }, label)), /*#__PURE__*/React.createElement("span", {
      style: {
        ...numS(28),
        color: t ? t[1] : '#000'
      }
    }, value, unit && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        color: 'hsl(var(--muted-foreground))',
        marginLeft: 4
      }
    }, unit)));
  }
  function V2Placeholder({
    label
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        borderStyle: 'dashed'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '64px 24px',
        textAlign: 'center',
        color: 'hsl(var(--muted-foreground))',
        fontSize: 14
      }
    }, "Widok ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#000'
      }
    }, label), " \u2014 tre\u015B\u0107 jak w v1. Propozycja v2 dotyczy nawigacji i g\u0142\xF3wnych ekran\xF3w."));
  }
  function SectionTitle({
    icon,
    children,
    right
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("h3", {
      className: "ldw-card__title",
      style: {
        fontSize: 16
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: 18
    }), children), right);
  }
  Object.assign(window, {
    capS,
    numS,
    TONE_V2,
    NavItemV2,
    SidebarShell,
    TaskCard,
    StatTile,
    V2Placeholder,
    SectionTitle
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/ShellV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/Warehouse.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Tabs,
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Badge,
    Button,
    Icon,
    Input,
    Label,
    Textarea,
    Select,
    Table
  } = window.LodowatoDesignSystem_3fea07;
  const STOCK = [{
    id: 'b1',
    name: 'Śmietanka',
    color: '#FEF3C7',
    no: 'P-20261128-02',
    date: '28 listopada 2026',
    qty: 14,
    st: 'ok'
  }, {
    id: 'b2',
    name: 'Pistacja',
    color: '#D1FAE5',
    no: 'P-20261205-01',
    date: '5 grudnia 2026',
    qty: 6,
    st: 'ripening'
  }, {
    id: 'b3',
    name: 'Truskawka',
    color: '#FECACA',
    no: 'P-20261201-03',
    date: '1 grudnia 2026',
    qty: 9,
    st: 'ok'
  }, {
    id: 'b4',
    name: 'Czekolada',
    color: '#92400E',
    no: 'P-20261015-01',
    date: '15 października 2026',
    qty: 3,
    st: 'stale'
  }, {
    id: 'b5',
    name: 'Mango sorbet',
    color: '#6EE7B7',
    no: 'P-20261202-02',
    date: '2 grudnia 2026',
    qty: 11,
    st: 'ok'
  }];
  const ST = {
    ok: ['OK', 'CheckCircle', '#D1FAE5', '#065F46', '#6EE7B7'],
    ripening: ['DOJRZEWANIE', 'Clock', 'var(--status-amber-100)', 'var(--status-amber-800)', 'var(--status-amber-300)'],
    stale: ['ZALEGAJĄCE', 'AlertTriangle', 'hsl(var(--destructive) / .1)', 'hsl(var(--destructive))', 'hsl(var(--destructive) / .3)']
  };
  function InventoryList({
    stock
  }) {
    const total = stock.reduce((s, i) => s + i.qty, 0);
    const stale = stock.filter(i => i.st === 'stale').length;
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement(CardTitle, {
      icon: "Package"
    }, "Stan Magazynowy"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Badge, {
      variant: "secondary",
      style: {
        fontSize: 14
      }
    }, total, " szt. \u0142\u0105cznie"), stale > 0 && /*#__PURE__*/React.createElement(Badge, {
      style: {
        fontSize: 14,
        background: 'hsl(var(--destructive) / .1)',
        color: 'hsl(var(--destructive))',
        borderColor: 'hsl(var(--destructive) / .3)'
      }
    }, stale, " zalegaj\u0105cych")))), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      columns: [{
        key: 'name',
        label: th('Smak'),
        render: r => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 32,
            height: 32,
            borderRadius: 8,
            flexShrink: 0,
            background: r.color
          }
        }), /*#__PURE__*/React.createElement("span", {
          style: {
            fontWeight: 700
          }
        }, r.name))
      }, {
        key: 'no',
        label: th('Nr Partii'),
        render: r => /*#__PURE__*/React.createElement("span", {
          style: {
            fontFamily: 'ui-monospace, monospace',
            fontSize: 14,
            color: 'hsl(var(--muted-foreground))'
          }
        }, r.no)
      }, {
        key: 'date',
        label: th('Data Produkcji'),
        render: r => /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 16
          }
        }, r.date)
      }, {
        key: 'qty',
        label: th('Ilość'),
        align: 'center',
        render: r => /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 20,
            fontWeight: 900
          }
        }, r.qty), /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 14,
            color: 'hsl(var(--muted-foreground))',
            marginLeft: 4
          }
        }, "szt."))
      }, {
        key: 'st',
        label: th('Status'),
        align: 'center',
        render: r => {
          const s = ST[r.st];
          return /*#__PURE__*/React.createElement(Badge, {
            icon: s[1],
            style: {
              background: s[2],
              color: s[3],
              borderColor: s[4]
            }
          }, s[0]);
        }
      }],
      rows: stock
    }))));
  }
  function ReportLossForm({
    stock,
    onReport
  }) {
    const [b, setB] = React.useState('');
    const [q, setQ] = React.useState('');
    const [n, setN] = React.useState('');
    const item = stock.find(s => s.id === b);
    const max = item ? item.qty : 0;
    const ok = b && Number(q) > 0 && Number(q) <= max && n.trim();
    return /*#__PURE__*/React.createElement(Card, {
      style: {
        maxWidth: 640
      }
    }, /*#__PURE__*/React.createElement(CardHeader, null, /*#__PURE__*/React.createElement(CardTitle, {
      icon: /*#__PURE__*/React.createElement(Icon, {
        name: "AlertTriangle",
        size: 20,
        color: "var(--status-orange)"
      }),
      style: {
        fontSize: 16,
        textTransform: 'none',
        letterSpacing: 0,
        fontWeight: 600
      }
    }, "Zg\u0142o\u015B strat\u0119 towaru")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, null, "Partia *"), /*#__PURE__*/React.createElement(Select, {
      value: b,
      onChange: e => setB(e.target.value),
      placeholder: "Wybierz parti\u0119...",
      options: stock.map(s => ({
        value: s.id,
        label: s.name + ' — #' + s.no + ' (' + s.qty + ' szt)'
      }))
    })), /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, null, "Ilo\u015B\u0107 (max ", max, ") *"), /*#__PURE__*/React.createElement(Input, {
      type: "number",
      min: 1,
      max: max,
      value: q,
      onChange: e => setQ(e.target.value),
      placeholder: "Podaj ilo\u015B\u0107..."
    })), /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, null, "Pow\xF3d straty *"), /*#__PURE__*/React.createElement(Textarea, {
      value: n,
      onChange: e => setN(e.target.value),
      placeholder: "Opisz przyczyn\u0119 straty..."
    })), /*#__PURE__*/React.createElement(Button, {
      block: true,
      disabled: !ok,
      onClick: () => {
        onReport(b, Number(q));
        setB('');
        setQ('');
        setN('');
      }
    }, "Zg\u0142o\u015B strat\u0119"))));
  }
  function WarehouseDashboard({
    onLogout
  }) {
    const [stock, setStock] = React.useState(STOCK);
    const [toast, showToast] = useKitToast();
    const report = (id, q) => {
      setStock(s => s.map(x => x.id === id ? {
        ...x,
        qty: x.qty - q
      } : x).filter(x => x.qty > 0));
      showToast({
        title: 'Strata zgłoszona',
        description: 'Odnotowano stratę ' + q + ' szt.'
      });
    };
    return /*#__PURE__*/React.createElement(DashboardLayout, {
      role: "MAGAZYN",
      userName: "Tomasz Lewandowski",
      onLogout: onLogout
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 32
      }
    }, /*#__PURE__*/React.createElement(PageHero, {
      size: "lg",
      title: "Mro\u017Ania Centralna",
      description: "Przegl\u0105daj stan mro\u017Ani centralnej, realizuj wewn\u0119trzne transfery do POS, przyjmuj zwroty oraz zg\u0142aszaj straty. Zam\xF3wienia B2B obs\u0142uguje Logistyka."
    }), /*#__PURE__*/React.createElement(Tabs, {
      variant: "bold",
      fullWidth: true,
      defaultValue: "inventory",
      tabs: [{
        value: 'inventory',
        label: 'Stan Magazynu',
        icon: 'Package'
      }, {
        value: 'transfer',
        label: 'Wydanie Towaru',
        icon: 'Truck'
      }, {
        value: 'returns',
        label: 'Zwroty',
        icon: 'RotateCcw'
      }, {
        value: 'losses',
        label: 'Straty',
        icon: 'AlertTriangle'
      }]
    }, t => /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 8
      }
    }, t === 'inventory' ? /*#__PURE__*/React.createElement(InventoryList, {
      stock: stock
    }) : t === 'losses' ? /*#__PURE__*/React.createElement(ReportLossForm, {
      stock: stock,
      onReport: report
    }) : /*#__PURE__*/React.createElement(NotRecreated, {
      name: t === 'transfer' ? 'Wydanie Towaru' : 'Zwroty'
    })))), toast);
  }
  window.WarehouseDashboard = WarehouseDashboard;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/Warehouse.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/WarehouseV2.jsx
try { (() => {
(() => {
  const {
    PageHero,
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Badge,
    Button,
    Icon,
    Input,
    Label,
    Textarea,
    Select,
    Progress,
    Table
  } = window.LodowatoDesignSystem_3fea07;
  const FL = {
    sm: ['Śmietanka', '#FEF3C7'],
    pi: ['Pistacja', '#D1FAE5'],
    tr: ['Truskawka', '#FECACA'],
    cz: ['Czekolada', '#92400E'],
    ma: ['Mango sorbet', '#6EE7B7'],
    ti: ['Tiramisu', '#C4B5FD'],
    ka: ['Słony karmel', '#FCD34D'],
    wa: ['Wanilia Bourbon', '#FEF3C7'],
    dy: ['Dyniowe', '#FDE68A']
  };
  const BATCHES = [{
    id: 'b1',
    f: 'sm',
    no: 'P-1128-02',
    age: '7 dni',
    days: 7,
    qty: 8,
    st: 'ok'
  }, {
    id: 'b2',
    f: 'sm',
    no: 'P-1203-01',
    age: '2 dni',
    days: 2,
    qty: 10,
    st: 'ok'
  }, {
    id: 'b3',
    f: 'pi',
    no: 'P-1205-01',
    age: '9 h',
    days: 0,
    qty: 6,
    st: 'ripening'
  }, {
    id: 'b4',
    f: 'pi',
    no: 'P-1130-03',
    age: '5 dni',
    days: 5,
    qty: 3,
    st: 'ok'
  }, {
    id: 'b5',
    f: 'tr',
    no: 'P-1201-03',
    age: '4 dni',
    days: 4,
    qty: 9,
    st: 'ok'
  }, {
    id: 'b6',
    f: 'cz',
    no: 'P-1015-01',
    age: '51 dni',
    days: 51,
    qty: 3,
    st: 'stale'
  }, {
    id: 'b7',
    f: 'cz',
    no: 'P-1202-02',
    age: '3 dni',
    days: 3,
    qty: 12,
    st: 'ok'
  }, {
    id: 'b8',
    f: 'ma',
    no: 'P-1202-02',
    age: '3 dni',
    days: 3,
    qty: 11,
    st: 'ok'
  }, {
    id: 'b9',
    f: 'ti',
    no: 'P-1205-02',
    age: '6 h',
    days: 0,
    qty: 4,
    st: 'ripening'
  }, {
    id: 'b10',
    f: 'ti',
    no: 'P-1129-01',
    age: '6 dni',
    days: 6,
    qty: 2,
    st: 'ok'
  }, {
    id: 'b11',
    f: 'ka',
    no: 'P-1127-01',
    age: '8 dni',
    days: 8,
    qty: 7,
    st: 'ok'
  }, {
    id: 'b12',
    f: 'ka',
    no: 'P-1204-03',
    age: '1 dzień',
    days: 1,
    qty: 5,
    st: 'ok'
  }, {
    id: 'b13',
    f: 'wa',
    no: 'P-1203-02',
    age: '2 dni',
    days: 2,
    qty: 16,
    st: 'ok'
  }, {
    id: 'b14',
    f: 'dy',
    no: 'P-1020-02',
    age: '46 dni',
    days: 46,
    qty: 2,
    st: 'stale'
  }, {
    id: 'b15',
    f: 'dy',
    no: 'P-1201-01',
    age: '4 dni',
    days: 4,
    qty: 3,
    st: 'ok'
  }];
  const RETURNS = [{
    id: 'r1',
    from: 'Auto 1',
    who: 'Krzysztof Wójcik',
    when: 'dziś 10:40',
    reason: 'Niesprzedane — klient zamknięty',
    items: [['tr', 2]],
    empty: 6
  }, {
    id: 'r2',
    from: 'POS Molo',
    who: 'Ola Mazur',
    when: 'dziś 08:15',
    reason: 'Koniec sezonu w punkcie',
    items: [['ma', 1], ['dy', 1]],
    empty: 4
  }, {
    id: 'r3',
    from: 'Auto 2',
    who: 'Michał Zając',
    when: 'wczoraj 17:50',
    reason: 'Uszkodzone opakowanie',
    items: [['sm', 1]],
    empty: 9,
    done: 'Do utylizacji'
  }];
  const LEDGER = [['10:42', 'in', 'Produkcja', 'pi', 'P-1205-01', 6, 'Produkcja → Mroźnia', 'Piotr Zieliński'], ['10:15', 'out', 'Wydanie', 'sm', 'P-1128-02', -4, 'Mroźnia → Auto 1', 'Tomasz Lewandowski'], ['10:15', 'out', 'Wydanie', 'tr', 'P-1201-03', -2, 'Mroźnia → Auto 1', 'Tomasz Lewandowski'], ['09:30', 'in', 'Produkcja', 'ti', 'P-1205-02', 4, 'Produkcja → Mroźnia', 'Piotr Zieliński'], ['09:02', 'adj', 'Korekta', 'ka', 'P-1127-01', 1, 'Inwentaryzacja', 'Marta Wiśniewska'], ['08:40', 'out', 'Wydanie', 'ma', 'P-1202-02', -3, 'Mroźnia → POS Plac Kaszubski', 'Tomasz Lewandowski'], ['08:12', 'loss', 'Strata', 'cz', 'P-1015-01', -1, 'Rozmrożenie', 'Tomasz Lewandowski'], ['wcz. 17:55', 'ret', 'Zwrot', 'sm', 'P-1128-02', 1, 'Auto 2 → Mroźnia', 'Michał Zając'], ['wcz. 16:20', 'in', 'Produkcja', 'sm', 'P-1203-01', 10, 'Produkcja → Mroźnia', 'Piotr Zieliński'], ['wcz. 14:05', 'out', 'Wydanie', 'pi', 'P-1130-03', -3, 'Mroźnia → POS Rynek Sopot', 'Tomasz Lewandowski']];
  const LT = {
    in: ['#D1FAE5', '#065F46'],
    out: ['var(--status-blue-100)', 'var(--status-blue-700)'],
    ret: ['hsl(var(--brand-peach))', '#000'],
    loss: ['hsl(var(--brand-red) / .1)', 'hsl(var(--brand-red))'],
    adj: ['hsl(var(--muted))', '#000']
  };
  const LOSSES = [['wczoraj', 'cz', 'P-1015-01', 1, 'Rozmrożenie'], ['3 gru', 'sm', 'P-1120-01', 2, 'Uszkodzona kuweta'], ['28 lis', 'dy', 'P-1020-02', 1, 'Przeterminowane']];
  const ST = {
    ok: ['OK', '#059669', '#D1FAE5'],
    ripening: ['Dojrzewa', 'var(--status-amber-700)', 'var(--status-amber-100)'],
    stale: ['Zalega', 'hsl(var(--brand-red))', 'hsl(var(--brand-red) / .1)']
  };
  const TRANSFERS = [{
    id: 't1',
    to: 'POS Rynek Sopot',
    when: 'na 12:00',
    items: [['pi', 2], ['sm', 3], ['ma', 1]]
  }, {
    id: 't2',
    to: 'POS Molo',
    when: 'na 14:00',
    items: [['cz', 2], ['tr', 2]]
  }, {
    id: 't3',
    to: 'POS Plac Kaszubski',
    when: 'na 15:30',
    items: [['wa', 3], ['ka', 2], ['sm', 2]]
  }, {
    id: 't4',
    to: 'POS Park Oliwski',
    when: 'jutro 09:00',
    items: [['ti', 1], ['tr', 2], ['ma', 2]]
  }];
  function BatchPill({
    b,
    first
  }) {
    const s = ST[b.st];
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 10px',
        borderRadius: 10,
        background: s[2],
        border: first ? '2px solid #000' : '2px solid transparent'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: 'ui-monospace, monospace',
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, b.no), /*#__PURE__*/React.createElement("span", {
      style: numS(14)
    }, b.qty), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: s[1],
        textTransform: 'uppercase',
        letterSpacing: '.05em'
      }
    }, b.st === 'ok' ? b.age : s[0] + ' · ' + b.age));
  }
  function StockByFlavor({
    batches,
    compact
  }) {
    const [q, setQ] = React.useState('');
    const keys = Object.keys(FL).filter(k => FL[k][0].toLowerCase().includes(q.toLowerCase()));
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Snowflake",
      right: !compact && /*#__PURE__*/React.createElement("div", {
        style: {
          width: 260
        }
      }, /*#__PURE__*/React.createElement(Input, {
        icon: "Search",
        placeholder: "Szukaj smaku...",
        value: q,
        onChange: e => setQ(e.target.value)
      }))
    }, "Stan wg smaku"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Partie w kolejno\u015Bci wydawania (FIFO). Obramowana partia idzie pierwsza.")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column'
      }
    }, keys.map((k, i) => {
      const bs = batches.filter(b => b.f === k && b.qty > 0).sort((a, b) => b.days - a.days);
      const ready = bs.filter(b => b.st !== 'ripening');
      const total = bs.reduce((s, b) => s + b.qty, 0);
      return /*#__PURE__*/React.createElement("div", {
        key: k,
        style: {
          display: 'grid',
          gridTemplateColumns: '200px 80px minmax(0,1fr)',
          gap: 16,
          alignItems: 'center',
          padding: '12px 0',
          borderTop: i ? '1px solid hsl(var(--border))' : 'none'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 28,
          height: 28,
          borderRadius: 8,
          background: FL[k][1],
          flexShrink: 0
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontWeight: 700,
          fontSize: 14
        }
      }, FL[k][0])), /*#__PURE__*/React.createElement("span", {
        style: numS(20)
      }, total, " ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11,
          fontWeight: 700,
          color: 'hsl(var(--muted-foreground))'
        }
      }, "szt")), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap'
        }
      }, bs.map(b => /*#__PURE__*/React.createElement(BatchPill, {
        key: b.id,
        b: b,
        first: ready[0] && ready[0].id === b.id
      }))));
    }))));
  }
  function AgeCard({
    batches
  }) {
    const sum = st => batches.filter(b => b.st === st).reduce((s, b) => s + b.qty, 0);
    const total = batches.reduce((s, b) => s + b.qty, 0);
    const seg = [['ok', sum('ok')], ['ripening', sum('ripening')], ['stale', sum('stale')]];
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "Gauge"
    }, "Mro\u017Ania")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: capS
    }, "Zaj\u0119to\u015B\u0107"), /*#__PURE__*/React.createElement("span", {
      style: numS(14)
    }, total, " / 220")), /*#__PURE__*/React.createElement(Progress, {
      value: total / 220 * 100,
      height: 8
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      style: capS
    }, "Wiek partii"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        height: 12,
        borderRadius: 9999,
        overflow: 'hidden',
        marginTop: 6
      }
    }, seg.map(([k, v]) => /*#__PURE__*/React.createElement("div", {
      key: k,
      style: {
        width: v / total * 100 + '%',
        background: ST[k][1]
      }
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 16,
        marginTop: 8,
        flexWrap: 'wrap'
      }
    }, seg.map(([k, v]) => /*#__PURE__*/React.createElement("span", {
      key: k,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 12
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 8,
        height: 8,
        borderRadius: 9999,
        background: ST[k][1]
      }
    }), /*#__PURE__*/React.createElement("b", null, v), " ", ST[k][0].toLowerCase())))))));
  }
  function TransferCard({
    t,
    done,
    onIssue
  }) {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: done ? {
        opacity: .6
      } : null
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 900,
        fontSize: 16,
        textTransform: 'uppercase'
      }
    }, t.to), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, "Zapotrzebowanie ", t.when)), done ? /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-emerald)',
        color: '#fff'
      },
      icon: "Check"
    }, "Wydano") : /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-amber)',
        color: '#fff'
      }
    }, "Do wydania")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }
    }, t.items.map(([k, q]) => {
      const b = BATCHES.filter(x => x.f === k && x.st !== 'ripening').sort((a, c) => c.days - a.days)[0];
      return /*#__PURE__*/React.createElement("div", {
        key: k,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 14
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 14,
          height: 14,
          borderRadius: 9999,
          background: FL[k][1],
          border: '1px solid hsl(var(--border))'
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          flex: 1,
          fontWeight: 500
        }
      }, FL[k][0]), /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: 'ui-monospace, monospace',
          fontSize: 12,
          color: 'hsl(var(--muted-foreground))'
        }
      }, "z ", b ? b.no : '—'), /*#__PURE__*/React.createElement("span", {
        style: {
          ...numS(14),
          width: 48,
          textAlign: 'right'
        }
      }, q, " szt"));
    })), !done && /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      icon: "Truck",
      onClick: () => onIssue(t)
    }, "Wydaj towar")));
  }
  function LossForm({
    batches,
    onReport
  }) {
    const [b, setB] = React.useState('');
    const [q, setQ] = React.useState('');
    const [n, setN] = React.useState('');
    const item = batches.find(x => x.id === b);
    const max = item ? item.qty : 0;
    const ok = b && Number(q) > 0 && Number(q) <= max && n.trim();
    const reasons = ['Rozmrożenie', 'Uszkodzona kuweta', 'Przeterminowane', 'Inne'];
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: {
        maxWidth: 640
      }
    }, /*#__PURE__*/React.createElement(CardHeader, null, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "AlertTriangle"
    }, "Zg\u0142o\u015B strat\u0119")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true
    }, "Partia"), /*#__PURE__*/React.createElement(Select, {
      value: b,
      onChange: e => setB(e.target.value),
      placeholder: "Wybierz parti\u0119...",
      options: batches.map(x => ({
        value: x.id,
        label: FL[x.f][0] + ' — ' + x.no + ' (' + x.qty + ' szt)'
      }))
    })), /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true
    }, "Ilo\u015B\u0107 ", max ? '(max ' + max + ')' : ''), /*#__PURE__*/React.createElement(Input, {
      type: "number",
      value: q,
      onChange: e => setQ(e.target.value),
      placeholder: "0"
    })), /*#__PURE__*/React.createElement("div", {
      className: "ldw-field"
    }, /*#__PURE__*/React.createElement(Label, {
      caps: true
    }, "Pow\xF3d"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap'
      }
    }, reasons.map(r => /*#__PURE__*/React.createElement(Button, {
      key: r,
      size: "sm",
      variant: n === r ? 'default' : 'outline',
      style: {
        textTransform: 'none',
        letterSpacing: 0
      },
      onClick: () => setN(r)
    }, r))), n === 'Inne' && /*#__PURE__*/React.createElement(Textarea, {
      placeholder: "Opisz przyczyn\u0119 straty..."
    })), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      disabled: !ok,
      onClick: () => {
        onReport(b, Number(q));
        setB('');
        setQ('');
        setN('');
      }
    }, "Zg\u0142o\u015B strat\u0119"))));
  }
  function ReturnCard({
    r,
    onAccept
  }) {
    const [cond, setCond] = React.useState('sale');
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong",
      style: r.done ? {
        opacity: .65
      } : null
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 900,
        fontSize: 16,
        textTransform: 'uppercase'
      }
    }, r.from), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, r.who, " \xB7 ", r.when)), r.done ? /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-emerald)',
        color: '#fff'
      },
      icon: "Check"
    }, r.done) : /*#__PURE__*/React.createElement(Badge, {
      style: {
        background: 'var(--status-blue)',
        color: '#fff'
      }
    }, "Do przyj\u0119cia")), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 13,
        fontStyle: 'italic',
        color: 'hsl(var(--muted-foreground))'
      }
    }, "\u201E", r.reason, "\u201D"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }
    }, r.items.map(([k, q]) => /*#__PURE__*/React.createElement("div", {
      key: k,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 14,
        height: 14,
        borderRadius: 9999,
        background: FL[k][1],
        border: '1px solid hsl(var(--border))'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontWeight: 500
      }
    }, FL[k][0]), /*#__PURE__*/React.createElement("span", {
      style: numS(14)
    }, q, " szt"))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 14,
        color: 'hsl(var(--muted-foreground))'
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "Box",
      size: 14
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1
      }
    }, "Puste kuwety"), /*#__PURE__*/React.createElement("span", {
      style: {
        ...numS(14),
        color: '#000'
      }
    }, r.empty, " szt"))), !r.done && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 8
      }
    }, [['sale', 'Do sprzedaży'], ['waste', 'Do utylizacji']].map(([k, l]) => /*#__PURE__*/React.createElement(Button, {
      key: k,
      size: "sm",
      variant: cond === k ? 'default' : 'outline',
      onClick: () => setCond(k)
    }, l))), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      size: "lg",
      block: true,
      icon: "RotateCcw",
      onClick: () => onAccept(r, cond === 'sale' ? 'Do sprzedaży' : 'Do utylizacji')
    }, "Przyjmij zwrot"))));
  }
  function Ledger() {
    const [f, setF] = React.useState('all');
    const types = [['all', 'Wszystkie'], ['in', 'Produkcja'], ['out', 'Wydanie'], ['ret', 'Zwrot'], ['loss', 'Strata'], ['adj', 'Korekta']];
    const rows = LEDGER.filter(r => f === 'all' || r[1] === f).map((r, i) => ({
      id: i,
      r
    }));
    const th = t => /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 900,
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: '.05em',
        color: 'hsl(var(--muted-foreground))'
      }
    }, t);
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "BookOpen",
      right: /*#__PURE__*/React.createElement(Button, {
        variant: "outline",
        size: "sm",
        icon: "Download"
      }, "Eksport CSV")
    }, "Dziennik ruch\xF3w"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6,
        flexWrap: 'wrap',
        marginTop: 8
      }
    }, types.map(([k, l]) => /*#__PURE__*/React.createElement(Button, {
      key: k,
      size: "sm",
      variant: f === k ? 'default' : 'outline',
      onClick: () => setF(k)
    }, l)))), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        borderRadius: 12,
        border: '2px solid hsl(var(--border))',
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement(Table, {
      compact: true,
      columns: [{
        key: 't',
        label: th('Czas'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 13,
            color: 'hsl(var(--muted-foreground))',
            whiteSpace: 'nowrap'
          }
        }, r[0])
      }, {
        key: 'ty',
        label: th('Typ'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement(Badge, {
          style: {
            background: LT[r[1]][0],
            color: LT[r[1]][1]
          }
        }, r[2])
      }, {
        key: 'f',
        label: th('Smak'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("div", {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            whiteSpace: 'nowrap'
          }
        }, /*#__PURE__*/React.createElement("span", {
          style: {
            width: 14,
            height: 14,
            borderRadius: 9999,
            background: FL[r[3]][1],
            border: '1px solid hsl(var(--border))'
          }
        }), /*#__PURE__*/React.createElement("b", null, FL[r[3]][0]))
      }, {
        key: 'b',
        label: th('Partia'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: {
            fontFamily: 'ui-monospace, monospace',
            fontSize: 12,
            color: 'hsl(var(--muted-foreground))',
            whiteSpace: 'nowrap'
          }
        }, r[4])
      }, {
        key: 'q',
        label: th('Ilość'),
        align: 'right',
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: {
            ...numS(16),
            color: r[5] > 0 ? '#059669' : 'hsl(var(--brand-red))'
          }
        }, r[5] > 0 ? '+' : '', r[5])
      }, {
        key: 'w',
        label: th('Ruch'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 13
          }
        }, r[6])
      }, {
        key: 'u',
        label: th('Kto'),
        render: ({
          r
        }) => /*#__PURE__*/React.createElement("span", {
          style: {
            fontSize: 13,
            color: 'hsl(var(--muted-foreground))'
          }
        }, r[7])
      }],
      rows: rows
    }))));
  }
  function LossHistory() {
    return /*#__PURE__*/React.createElement(Card, {
      variant: "strong"
    }, /*#__PURE__*/React.createElement(CardHeader, {
      style: {
        paddingBottom: 12
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      icon: "History"
    }, "Ostatnie straty")), /*#__PURE__*/React.createElement(CardContent, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column'
      }
    }, LOSSES.map(([d, k, no, q, why], i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 0',
        borderTop: i ? '1px solid hsl(var(--border))' : 'none'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 28,
        height: 28,
        borderRadius: 8,
        background: FL[k][1],
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, FL[k][0], " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: 'ui-monospace, monospace',
        fontSize: 12,
        fontWeight: 400,
        color: 'hsl(var(--muted-foreground))'
      }
    }, no)), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12,
        color: 'hsl(var(--muted-foreground))'
      }
    }, d, " \xB7 ", why)), /*#__PURE__*/React.createElement("span", {
      style: {
        ...numS(16),
        color: 'hsl(var(--brand-red))'
      }
    }, "\u2212", q))))));
  }
  function WarehouseV2() {
    const [active, setActive] = React.useState('dashboard');
    const [batches, setBatches] = React.useState(BATCHES);
    const [issued, setIssued] = React.useState([]);
    const [doneTasks, setDoneTasks] = React.useState([]);
    const [returns, setReturns] = React.useState(RETURNS);
    const pendingR = returns.filter(r => !r.done);
    const [toast, showToast] = useKitToast();
    const pendingT = TRANSFERS.filter(t => !issued.includes(t.id));
    const groups = [{
      group: 'Mroźnia',
      items: [{
        value: 'dashboard',
        label: 'Pulpit',
        icon: 'LayoutDashboard'
      }, {
        value: 'stock',
        label: 'Stan magazynu',
        icon: 'Package'
      }]
    }, {
      group: 'Ruchy',
      items: [{
        value: 'transfer',
        label: 'Wydanie do POS',
        icon: 'Truck',
        count: pendingT.length
      }, {
        value: 'returns',
        label: 'Zwroty',
        icon: 'RotateCcw',
        count: pendingR.length
      }, {
        value: 'losses',
        label: 'Straty',
        icon: 'AlertTriangle'
      }]
    }, {
      group: 'Historia',
      items: [{
        value: 'ledger',
        label: 'Dziennik ruchów',
        icon: 'BookOpen'
      }]
    }];
    const issue = t => {
      setIssued(x => [...x, t.id]);
      showToast({
        title: 'Wydano towar',
        description: t.to + ' — ' + t.items.reduce((s, i) => s + i[1], 0) + ' szt'
      });
    };
    const tasks = [...pendingT.map(t => ({
      id: t.id,
      tone: 'amber',
      icon: 'Truck',
      title: 'Wydanie do ' + t.to,
      sub: t.items.reduce((s, i) => s + i[1], 0) + ' kuwet · ' + t.when,
      action: 'Wydaj',
      onAction: () => setActive('transfer')
    })), ...pendingR.map(r => ({
      id: r.id,
      tone: 'blue',
      icon: 'RotateCcw',
      title: 'Zwrot z ' + r.from,
      sub: r.items.reduce((s, i) => s + i[1], 0) + ' kuwet + ' + r.empty + ' pustych · ' + r.who,
      action: 'Przyjmij',
      onAction: () => setActive('returns')
    })), {
      id: 's2',
      tone: 'red',
      icon: 'AlertTriangle',
      title: 'Partia zalega: Dyniowe P-1020-02',
      sub: '46 dni w mroźni · 2 szt',
      action: 'Zdecyduj',
      onAction: () => setActive('losses')
    }, {
      id: 's1',
      tone: 'red',
      icon: 'AlertTriangle',
      title: 'Partia zalega: Czekolada P-1015-01',
      sub: '51 dni w mroźni · 3 szt',
      action: 'Zdecyduj',
      onAction: () => setActive('losses')
    }].filter(t => !doneTasks.includes(t.id));
    const label = groups.flatMap(g => g.items).find(i => i.value === active).label;
    const total = batches.reduce((s, b) => s + b.qty, 0);
    return /*#__PURE__*/React.createElement(SidebarShell, {
      role: "MAGAZYN",
      userName: "Tomasz Lewandowski",
      groups: groups,
      active: active,
      onNav: setActive
    }, active === 'dashboard' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Mro\u017Ania Centralna",
      description: 'sobota, 5 grudnia · ' + tasks.length + (tasks.length === 1 ? ' zadanie' : tasks.length < 5 && tasks.length > 1 ? ' zadania' : ' zadań') + ' na dziś'
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "outline",
      icon: "AlertTriangle",
      style: {
        background: 'rgb(255 255 255 / .8)'
      },
      onClick: () => setActive('losses')
    }, "Strata"), /*#__PURE__*/React.createElement(Button, {
      variant: "brand",
      icon: "Truck",
      onClick: () => setActive('transfer')
    }, "Wydaj towar")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement(StatTile, {
      label: "Na stanie",
      value: total,
      unit: "szt",
      icon: "Package"
    }), /*#__PURE__*/React.createElement(StatTile, {
      label: "Dojrzewa",
      value: batches.filter(b => b.st === 'ripening').reduce((s, b) => s + b.qty, 0),
      unit: "szt",
      tone: "amber",
      icon: "Clock"
    }), /*#__PURE__*/React.createElement(StatTile, {
      label: "Zalega",
      value: batches.filter(b => b.st === 'stale').reduce((s, b) => s + b.qty, 0),
      unit: "szt",
      tone: "red",
      icon: "AlertTriangle"
    }), /*#__PURE__*/React.createElement(StatTile, {
      label: "Do wydania dzi\u015B",
      value: pendingT.reduce((s, t) => s + t.items.reduce((a, i) => a + i[1], 0), 0),
      unit: "szt",
      icon: "Truck"
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.6fr) minmax(280px, 1fr)',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(TaskCard, {
      items: tasks,
      onDone: id => setDoneTasks(x => [...x, id])
    }), /*#__PURE__*/React.createElement(AgeCard, {
      batches: batches
    })), /*#__PURE__*/React.createElement(StockByFlavor, {
      batches: batches,
      compact: true
    })), active === 'stock' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Stan magazynu",
      description: "Wszystkie partie w mro\u017Ani, pogrupowane wg smaku. Wydawaj od najstarszej gotowej partii."
    }), /*#__PURE__*/React.createElement(StockByFlavor, {
      batches: batches
    })), active === 'transfer' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Wydanie do POS",
      description: "Zapotrzebowania z punkt\xF3w sprzeda\u017Cy na dzi\u015B. System podpowiada parti\u0119 zgodnie z FIFO."
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 16
      }
    }, TRANSFERS.map(t => /*#__PURE__*/React.createElement(TransferCard, {
      key: t.id,
      t: t,
      done: issued.includes(t.id),
      onIssue: issue
    })))), active === 'losses' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Straty",
      description: "Zg\u0142o\u015B utrat\u0119 towaru. Wybierz parti\u0119, ilo\u015B\u0107 i pow\xF3d."
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
        gap: 24,
        alignItems: 'start'
      }
    }, /*#__PURE__*/React.createElement(LossForm, {
      batches: batches,
      onReport: (id, q) => {
        setBatches(x => x.map(b => b.id === id ? {
          ...b,
          qty: b.qty - q
        } : b));
        showToast({
          title: 'Strata zgłoszona',
          description: 'Odnotowano stratę ' + q + ' szt.'
        });
      }
    }), /*#__PURE__*/React.createElement(LossHistory, null))), active === 'returns' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Zwroty",
      description: "Towar i puste kuwety wracaj\u0105ce z aut i punkt\xF3w sprzeda\u017Cy. Oce\u0144 stan i przyjmij na magazyn."
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 16,
        alignItems: 'start'
      }
    }, returns.map(r => /*#__PURE__*/React.createElement(ReturnCard, {
      key: r.id,
      r: r,
      onAccept: (x, c) => {
        setReturns(a => a.map(y => y.id === x.id ? {
          ...y,
          done: c
        } : y));
        showToast({
          title: 'Zwrot przyjęty',
          description: x.from + ' · ' + c
        });
      }
    })))), active === 'ledger' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(PageHero, {
      title: "Dziennik ruch\xF3w",
      description: "Ka\u017Cde przyj\u0119cie, wydanie, zwrot, strata i korekta w mro\u017Ani centralnej."
    }), /*#__PURE__*/React.createElement(Ledger, null)), toast);
  }
  window.WarehouseV2 = WarehouseV2;
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/WarehouseV2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/craftos/tweaks-panel.jsx
try { (() => {
// @ds-adherence-ignore -- omelette starter scaffold (raw elements/hex/px by design)
// Copied omelette starter. Re-running copy_starter_component with this kind overwrites this file with the latest version (page content is unaffected).

/* BEGIN USAGE */
// tweaks-panel.jsx
// Reusable Tweaks shell + form-control helpers.
// Exports (to window): useTweaks, TweaksPanel, TweakSection, TweakRow, TweakSlider,
//   TweakToggle, TweakRadio, TweakSelect, TweakText, TweakNumber, TweakColor, TweakButton.
//
// Owns the host protocol (listens for __activate_edit_mode / __deactivate_edit_mode,
// posts __edit_mode_available / __edit_mode_set_keys / __edit_mode_dismissed) so
// individual prototypes don't re-roll it. Ships a consistent set of controls so you
// don't hand-draw <input type="range">, segmented radios, steppers, etc.
//
// Usage (in an HTML file that loads React + Babel):
//
//   const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
//     "primaryColor": "#D97757",
//     "palette": ["#D97757", "#29261b", "#f6f4ef"],
//     "fontSize": 16,
//     "density": "regular",
//     "dark": false
//   }/*EDITMODE-END*/;
//
//   function App() {
//     const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
//     return (
//       <div style={{ fontSize: t.fontSize, color: t.primaryColor }}>
//         Hello
//         <TweaksPanel>
//           <TweakSection label="Typography" />
//           <TweakSlider label="Font size" value={t.fontSize} min={10} max={32} unit="px"
//                        onChange={(v) => setTweak('fontSize', v)} />
//           <TweakRadio  label="Density" value={t.density}
//                        options={['compact', 'regular', 'comfy']}
//                        onChange={(v) => setTweak('density', v)} />
//           <TweakSection label="Theme" />
//           <TweakColor  label="Primary" value={t.primaryColor}
//                        options={['#D97757', '#2A6FDB', '#1F8A5B', '#7A5AE0']}
//                        onChange={(v) => setTweak('primaryColor', v)} />
//           <TweakColor  label="Palette" value={t.palette}
//                        options={[['#D97757', '#29261b', '#f6f4ef'],
//                                  ['#475569', '#0f172a', '#f1f5f9']]}
//                        onChange={(v) => setTweak('palette', v)} />
//           <TweakToggle label="Dark mode" value={t.dark}
//                        onChange={(v) => setTweak('dark', v)} />
//         </TweaksPanel>
//       </div>
//     );
//   }
//
// TweakRadio is the segmented control for 2–3 short options (auto-falls-back to
// TweakSelect past ~16/~10 chars per label); reach for TweakSelect directly when
// options are many or long. For color tweaks always curate 3-4 options rather than
// a free picker; an option can also be a whole 2–5 color palette (the stored value
// is the array). The Tweak* controls are a floor, not a ceiling — build custom
// controls inside the panel if a tweak calls for UI they don't cover.
/* END USAGE */
// ─────────────────────────────────────────────────────────────────────────────

const __TWEAKS_STYLE = `
  .twk-panel{position:fixed;right:16px;bottom:16px;z-index:2147483646;width:280px;
    max-height:calc(100vh - 32px);display:flex;flex-direction:column;
    transform:scale(var(--dc-inv-zoom,1));transform-origin:bottom right;
    background:rgba(250,249,247,.78);color:#29261b;
    -webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%);
    border:.5px solid rgba(255,255,255,.6);border-radius:14px;
    box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 12px 40px rgba(0,0,0,.18);
    font:11.5px/1.4 ui-sans-serif,system-ui,-apple-system,sans-serif;overflow:hidden}
  .twk-hd{display:flex;align-items:center;justify-content:space-between;
    padding:10px 8px 10px 14px;cursor:move;user-select:none}
  .twk-hd b{font-size:12px;font-weight:600;letter-spacing:.01em}
  .twk-x{appearance:none;border:0;background:transparent;color:rgba(41,38,27,.55);
    width:22px;height:22px;border-radius:6px;cursor:default;font-size:13px;line-height:1}
  .twk-x:hover{background:rgba(0,0,0,.06);color:#29261b}
  .twk-body{padding:2px 14px 14px;display:flex;flex-direction:column;gap:10px;
    overflow-y:auto;overflow-x:hidden;min-height:0;
    scrollbar-width:thin;scrollbar-color:rgba(0,0,0,.15) transparent}
  .twk-body::-webkit-scrollbar{width:8px}
  .twk-body::-webkit-scrollbar-track{background:transparent;margin:2px}
  .twk-body::-webkit-scrollbar-thumb{background:rgba(0,0,0,.15);border-radius:4px;
    border:2px solid transparent;background-clip:content-box}
  .twk-body::-webkit-scrollbar-thumb:hover{background:rgba(0,0,0,.25);
    border:2px solid transparent;background-clip:content-box}
  .twk-row{display:flex;flex-direction:column;gap:5px}
  .twk-row-h{flex-direction:row;align-items:center;justify-content:space-between;gap:10px}
  .twk-lbl{display:flex;justify-content:space-between;align-items:baseline;
    color:rgba(41,38,27,.72)}
  .twk-lbl>span:first-child{font-weight:500}
  .twk-val{color:rgba(41,38,27,.5);font-variant-numeric:tabular-nums}

  .twk-sect{font-size:10px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;
    color:rgba(41,38,27,.45);padding:10px 0 0}
  .twk-sect:first-child{padding-top:0}

  .twk-field{appearance:none;box-sizing:border-box;width:100%;min-width:0;height:26px;padding:0 8px;
    border:.5px solid rgba(0,0,0,.1);border-radius:7px;
    background:rgba(255,255,255,.6);color:inherit;font:inherit;outline:none}
  .twk-field:focus{border-color:rgba(0,0,0,.25);background:rgba(255,255,255,.85)}
  select.twk-field{padding-right:22px;
    background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path fill='rgba(0,0,0,.5)' d='M0 0h10L5 6z'/></svg>");
    background-repeat:no-repeat;background-position:right 8px center}

  .twk-slider{appearance:none;-webkit-appearance:none;width:100%;height:4px;margin:6px 0;
    border-radius:999px;background:rgba(0,0,0,.12);outline:none}
  .twk-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;
    width:14px;height:14px;border-radius:50%;background:#fff;
    border:.5px solid rgba(0,0,0,.12);box-shadow:0 1px 3px rgba(0,0,0,.2);cursor:default}
  .twk-slider::-moz-range-thumb{width:14px;height:14px;border-radius:50%;
    background:#fff;border:.5px solid rgba(0,0,0,.12);box-shadow:0 1px 3px rgba(0,0,0,.2);cursor:default}

  .twk-seg{position:relative;display:flex;padding:2px;border-radius:8px;
    background:rgba(0,0,0,.06);user-select:none}
  .twk-seg-thumb{position:absolute;top:2px;bottom:2px;border-radius:6px;
    background:rgba(255,255,255,.9);box-shadow:0 1px 2px rgba(0,0,0,.12);
    transition:left .15s cubic-bezier(.3,.7,.4,1),width .15s}
  .twk-seg.dragging .twk-seg-thumb{transition:none}
  .twk-seg button{appearance:none;position:relative;z-index:1;flex:1;border:0;
    background:transparent;color:inherit;font:inherit;font-weight:500;min-height:22px;
    border-radius:6px;cursor:default;padding:4px 6px;line-height:1.2;
    overflow-wrap:anywhere}

  .twk-toggle{position:relative;width:32px;height:18px;border:0;border-radius:999px;
    background:rgba(0,0,0,.15);transition:background .15s;cursor:default;padding:0}
  .twk-toggle[data-on="1"]{background:#34c759}
  .twk-toggle i{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;
    background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .15s}
  .twk-toggle[data-on="1"] i{transform:translateX(14px)}

  .twk-num{display:flex;align-items:center;box-sizing:border-box;min-width:0;height:26px;padding:0 0 0 8px;
    border:.5px solid rgba(0,0,0,.1);border-radius:7px;background:rgba(255,255,255,.6)}
  .twk-num-lbl{font-weight:500;color:rgba(41,38,27,.6);cursor:ew-resize;
    user-select:none;padding-right:8px}
  .twk-num input{flex:1;min-width:0;height:100%;border:0;background:transparent;
    font:inherit;font-variant-numeric:tabular-nums;text-align:right;padding:0 8px 0 0;
    outline:none;color:inherit;-moz-appearance:textfield}
  .twk-num input::-webkit-inner-spin-button,.twk-num input::-webkit-outer-spin-button{
    -webkit-appearance:none;margin:0}
  .twk-num-unit{padding-right:8px;color:rgba(41,38,27,.45)}

  .twk-btn{appearance:none;height:26px;padding:0 12px;border:0;border-radius:7px;
    background:rgba(0,0,0,.78);color:#fff;font:inherit;font-weight:500;cursor:default}
  .twk-btn:hover{background:rgba(0,0,0,.88)}
  .twk-btn.secondary{background:rgba(0,0,0,.06);color:inherit}
  .twk-btn.secondary:hover{background:rgba(0,0,0,.1)}

  .twk-swatch{appearance:none;-webkit-appearance:none;width:56px;height:22px;
    border:.5px solid rgba(0,0,0,.1);border-radius:6px;padding:0;cursor:default;
    background:transparent;flex-shrink:0}
  .twk-swatch::-webkit-color-swatch-wrapper{padding:0}
  .twk-swatch::-webkit-color-swatch{border:0;border-radius:5.5px}
  .twk-swatch::-moz-color-swatch{border:0;border-radius:5.5px}

  .twk-chips{display:flex;gap:6px}
  .twk-chip{position:relative;appearance:none;flex:1;min-width:0;height:46px;
    padding:0;border:0;border-radius:6px;overflow:hidden;cursor:default;
    box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 1px 2px rgba(0,0,0,.06);
    transition:transform .12s cubic-bezier(.3,.7,.4,1),box-shadow .12s}
  .twk-chip:hover{transform:translateY(-1px);
    box-shadow:0 0 0 .5px rgba(0,0,0,.18),0 4px 10px rgba(0,0,0,.12)}
  .twk-chip[data-on="1"]{box-shadow:0 0 0 1.5px rgba(0,0,0,.85),
    0 2px 6px rgba(0,0,0,.15)}
  .twk-chip>span{position:absolute;top:0;bottom:0;right:0;width:34%;
    display:flex;flex-direction:column;box-shadow:-1px 0 0 rgba(0,0,0,.1)}
  .twk-chip>span>i{flex:1;box-shadow:0 -1px 0 rgba(0,0,0,.1)}
  .twk-chip>span>i:first-child{box-shadow:none}
  .twk-chip svg{position:absolute;top:6px;left:6px;width:13px;height:13px;
    filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}
`;

// ── useTweaks ───────────────────────────────────────────────────────────────
// Single source of truth for tweak values. setTweak persists via the host
// (__edit_mode_set_keys → host rewrites the EDITMODE block on disk).
function useTweaks(defaults) {
  const [values, setValues] = React.useState(defaults);
  // Accepts either setTweak('key', value) or setTweak({ key: value, ... }) so a
  // useState-style call doesn't write a "[object Object]" key into the persisted
  // JSON block.
  const setTweak = React.useCallback((keyOrEdits, val) => {
    const edits = typeof keyOrEdits === 'object' && keyOrEdits !== null ? keyOrEdits : {
      [keyOrEdits]: val
    };
    setValues(prev => ({
      ...prev,
      ...edits
    }));
    window.parent.postMessage({
      type: '__edit_mode_set_keys',
      edits
    }, '*');
    // Same-window signal so in-page listeners (deck-stage rail thumbnails)
    // can react — the parent message only reaches the host, not peers.
    window.dispatchEvent(new CustomEvent('tweakchange', {
      detail: edits
    }));
  }, []);
  return [values, setTweak];
}

// ── TweaksPanel ─────────────────────────────────────────────────────────────
// Floating shell. Registers the protocol listener BEFORE announcing
// availability — if the announce ran first, the host's activate could land
// before our handler exists and the toolbar toggle would silently no-op.
// The close button posts __edit_mode_dismissed so the host's toolbar toggle
// flips off in lockstep; the host echoes __deactivate_edit_mode back which
// is what actually hides the panel.
function TweaksPanel({
  title = 'Tweaks',
  children
}) {
  const [open, setOpen] = React.useState(false);
  const dragRef = React.useRef(null);
  const offsetRef = React.useRef({
    x: 16,
    y: 16
  });
  const PAD = 16;
  const clampToViewport = React.useCallback(() => {
    const panel = dragRef.current;
    if (!panel) return;
    const w = panel.offsetWidth,
      h = panel.offsetHeight;
    const maxRight = Math.max(PAD, window.innerWidth - w - PAD);
    const maxBottom = Math.max(PAD, window.innerHeight - h - PAD);
    offsetRef.current = {
      x: Math.min(maxRight, Math.max(PAD, offsetRef.current.x)),
      y: Math.min(maxBottom, Math.max(PAD, offsetRef.current.y))
    };
    panel.style.right = offsetRef.current.x + 'px';
    panel.style.bottom = offsetRef.current.y + 'px';
  }, []);
  React.useEffect(() => {
    if (!open) return;
    clampToViewport();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', clampToViewport);
      return () => window.removeEventListener('resize', clampToViewport);
    }
    const ro = new ResizeObserver(clampToViewport);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, [open, clampToViewport]);
  React.useEffect(() => {
    const onMsg = e => {
      const t = e?.data?.type;
      if (t === '__activate_edit_mode') setOpen(true);else if (t === '__deactivate_edit_mode') setOpen(false);
    };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({
      type: '__edit_mode_available'
    }, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);
  const dismiss = () => {
    setOpen(false);
    window.parent.postMessage({
      type: '__edit_mode_dismissed'
    }, '*');
  };
  const onDragStart = e => {
    const panel = dragRef.current;
    if (!panel) return;
    const r = panel.getBoundingClientRect();
    const sx = e.clientX,
      sy = e.clientY;
    const startRight = window.innerWidth - r.right;
    const startBottom = window.innerHeight - r.bottom;
    const move = ev => {
      offsetRef.current = {
        x: startRight - (ev.clientX - sx),
        y: startBottom - (ev.clientY - sy)
      };
      clampToViewport();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // data-om-starter: inert presence marker — Claude Design's starter-usage
  // probe reads it. The closed panel renders nothing, so the marker rides
  // the <html> element as an attribute instead of a rendered node — zero
  // elements added, so page CSS (even structural selectors like
  // :nth-child) can never observe it. It records that the page WIRES a
  // tweaks panel, whether or not the panel is open. Keep this effect.
  React.useEffect(() => {
    document.documentElement.setAttribute('data-om-starter', 'tweaks-panel');
    return () => document.documentElement.removeAttribute('data-om-starter');
  }, []);
  if (!open) return null;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("style", null, __TWEAKS_STYLE), /*#__PURE__*/React.createElement("div", {
    ref: dragRef,
    className: "twk-panel",
    "data-omelette-chrome": "",
    style: {
      right: offsetRef.current.x,
      bottom: offsetRef.current.y
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "twk-hd",
    onMouseDown: onDragStart
  }, /*#__PURE__*/React.createElement("b", null, title), /*#__PURE__*/React.createElement("button", {
    className: "twk-x",
    "aria-label": "Close tweaks",
    onMouseDown: e => e.stopPropagation(),
    onClick: dismiss
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    className: "twk-body"
  }, children)));
}

// ── Layout helpers ──────────────────────────────────────────────────────────

function TweakSection({
  label,
  children
}) {
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "twk-sect"
  }, label), children);
}
function TweakRow({
  label,
  value,
  children,
  inline = false
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: inline ? 'twk-row twk-row-h' : 'twk-row'
  }, /*#__PURE__*/React.createElement("div", {
    className: "twk-lbl"
  }, /*#__PURE__*/React.createElement("span", null, label), value != null && /*#__PURE__*/React.createElement("span", {
    className: "twk-val"
  }, value)), children);
}

// ── Controls ────────────────────────────────────────────────────────────────

function TweakSlider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  onChange
}) {
  return /*#__PURE__*/React.createElement(TweakRow, {
    label: label,
    value: `${value}${unit}`
  }, /*#__PURE__*/React.createElement("input", {
    type: "range",
    className: "twk-slider",
    min: min,
    max: max,
    step: step,
    value: value,
    onChange: e => onChange(Number(e.target.value))
  }));
}
function TweakToggle({
  label,
  value,
  onChange
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "twk-row twk-row-h"
  }, /*#__PURE__*/React.createElement("div", {
    className: "twk-lbl"
  }, /*#__PURE__*/React.createElement("span", null, label)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "twk-toggle",
    "data-on": value ? '1' : '0',
    role: "switch",
    "aria-checked": !!value,
    onClick: () => onChange(!value)
  }, /*#__PURE__*/React.createElement("i", null)));
}
function TweakRadio({
  label,
  value,
  options,
  onChange
}) {
  const trackRef = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);
  // The active value is read by pointer-move handlers attached for the lifetime
  // of a drag — ref it so a stale closure doesn't fire onChange for every move.
  const valueRef = React.useRef(value);
  valueRef.current = value;

  // Segments wrap mid-word once per-segment width runs out. The track is
  // ~248px (280 panel − 28 body pad − 4 seg pad), each button loses 12px
  // to its own padding, and 11.5px system-ui averages ~6.3px/char — so 2
  // options fit ~16 chars each, 3 fit ~10. Past that (or >3 options), fall
  // back to a dropdown rather than wrap.
  const labelLen = o => String(typeof o === 'object' ? o.label : o).length;
  const maxLen = options.reduce((m, o) => Math.max(m, labelLen(o)), 0);
  const fitsAsSegments = maxLen <= ({
    2: 16,
    3: 10
  }[options.length] ?? 0);
  if (!fitsAsSegments) {
    // <select> emits strings — map back to the original option value so the
    // fallback stays type-preserving (numbers, booleans) like the segment path.
    const resolve = s => {
      const m = options.find(o => String(typeof o === 'object' ? o.value : o) === s);
      return m === undefined ? s : typeof m === 'object' ? m.value : m;
    };
    return /*#__PURE__*/React.createElement(TweakSelect, {
      label: label,
      value: value,
      options: options,
      onChange: s => onChange(resolve(s))
    });
  }
  const opts = options.map(o => typeof o === 'object' ? o : {
    value: o,
    label: o
  });
  const idx = Math.max(0, opts.findIndex(o => o.value === value));
  const n = opts.length;
  const segAt = clientX => {
    const r = trackRef.current.getBoundingClientRect();
    const inner = r.width - 4;
    const i = Math.floor((clientX - r.left - 2) / inner * n);
    return opts[Math.max(0, Math.min(n - 1, i))].value;
  };
  const onPointerDown = e => {
    setDragging(true);
    const v0 = segAt(e.clientX);
    if (v0 !== valueRef.current) onChange(v0);
    const move = ev => {
      if (!trackRef.current) return;
      const v = segAt(ev.clientX);
      if (v !== valueRef.current) onChange(v);
    };
    const up = () => {
      setDragging(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  return /*#__PURE__*/React.createElement(TweakRow, {
    label: label
  }, /*#__PURE__*/React.createElement("div", {
    ref: trackRef,
    role: "radiogroup",
    onPointerDown: onPointerDown,
    className: dragging ? 'twk-seg dragging' : 'twk-seg'
  }, /*#__PURE__*/React.createElement("div", {
    className: "twk-seg-thumb",
    style: {
      left: `calc(2px + ${idx} * (100% - 4px) / ${n})`,
      width: `calc((100% - 4px) / ${n})`
    }
  }), opts.map(o => /*#__PURE__*/React.createElement("button", {
    key: o.value,
    type: "button",
    role: "radio",
    "aria-checked": o.value === value
  }, o.label))));
}
function TweakSelect({
  label,
  value,
  options,
  onChange
}) {
  return /*#__PURE__*/React.createElement(TweakRow, {
    label: label
  }, /*#__PURE__*/React.createElement("select", {
    className: "twk-field",
    value: value,
    onChange: e => onChange(e.target.value)
  }, options.map(o => {
    const v = typeof o === 'object' ? o.value : o;
    const l = typeof o === 'object' ? o.label : o;
    return /*#__PURE__*/React.createElement("option", {
      key: v,
      value: v
    }, l);
  })));
}
function TweakText({
  label,
  value,
  placeholder,
  onChange
}) {
  return /*#__PURE__*/React.createElement(TweakRow, {
    label: label
  }, /*#__PURE__*/React.createElement("input", {
    className: "twk-field",
    type: "text",
    value: value,
    placeholder: placeholder,
    onChange: e => onChange(e.target.value)
  }));
}
function TweakNumber({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange
}) {
  const clamp = n => {
    if (min != null && n < min) return min;
    if (max != null && n > max) return max;
    return n;
  };
  const startRef = React.useRef({
    x: 0,
    val: 0
  });
  const onScrubStart = e => {
    e.preventDefault();
    startRef.current = {
      x: e.clientX,
      val: value
    };
    const decimals = (String(step).split('.')[1] || '').length;
    const move = ev => {
      const dx = ev.clientX - startRef.current.x;
      const raw = startRef.current.val + dx * step;
      const snapped = Math.round(raw / step) * step;
      onChange(clamp(Number(snapped.toFixed(decimals))));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "twk-num"
  }, /*#__PURE__*/React.createElement("span", {
    className: "twk-num-lbl",
    onPointerDown: onScrubStart
  }, label), /*#__PURE__*/React.createElement("input", {
    type: "number",
    value: value,
    min: min,
    max: max,
    step: step,
    onChange: e => onChange(clamp(Number(e.target.value)))
  }), unit && /*#__PURE__*/React.createElement("span", {
    className: "twk-num-unit"
  }, unit));
}

// Relative-luminance contrast pick — checkmarks drawn over a swatch need to
// read on both #111 and #fafafa without per-option configuration. Hex input
// only (#rgb / #rrggbb); named or rgb()/hsl() colors fall through to "light".
function __twkIsLight(hex) {
  const h = String(hex).replace('#', '');
  const x = h.length === 3 ? h.replace(/./g, c => c + c) : h.padEnd(6, '0');
  const n = parseInt(x.slice(0, 6), 16);
  if (Number.isNaN(n)) return true;
  const r = n >> 16 & 255,
    g = n >> 8 & 255,
    b = n & 255;
  return r * 299 + g * 587 + b * 114 > 148000;
}
const __TwkCheck = ({
  light
}) => /*#__PURE__*/React.createElement("svg", {
  viewBox: "0 0 14 14",
  "aria-hidden": "true"
}, /*#__PURE__*/React.createElement("path", {
  d: "M3 7.2 5.8 10 11 4.2",
  fill: "none",
  strokeWidth: "2.2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  stroke: light ? 'rgba(0,0,0,.78)' : '#fff'
}));

// TweakColor — curated color/palette picker. Each option is either a single
// hex string or an array of 1-5 hex strings; the card adapts — a lone color
// renders solid, a palette renders colors[0] as the hero (left ~2/3) with the
// rest stacked in a sharp column on the right. onChange emits the
// option in the shape it was passed (string stays string, array stays array).
// Without options it falls back to the native color input for back-compat.
function TweakColor({
  label,
  value,
  options,
  onChange
}) {
  if (!options || !options.length) {
    return /*#__PURE__*/React.createElement("div", {
      className: "twk-row twk-row-h"
    }, /*#__PURE__*/React.createElement("div", {
      className: "twk-lbl"
    }, /*#__PURE__*/React.createElement("span", null, label)), /*#__PURE__*/React.createElement("input", {
      type: "color",
      className: "twk-swatch",
      value: value,
      onChange: e => onChange(e.target.value)
    }));
  }
  // Native <input type=color> emits lowercase hex per the HTML spec, so
  // compare case-insensitively. String() guards JSON.stringify(undefined),
  // which returns the primitive undefined (no .toLowerCase).
  const key = o => String(JSON.stringify(o)).toLowerCase();
  const cur = key(value);
  return /*#__PURE__*/React.createElement(TweakRow, {
    label: label
  }, /*#__PURE__*/React.createElement("div", {
    className: "twk-chips",
    role: "radiogroup"
  }, options.map((o, i) => {
    const colors = Array.isArray(o) ? o : [o];
    const [hero, ...rest] = colors;
    const sup = rest.slice(0, 4);
    const on = key(o) === cur;
    return /*#__PURE__*/React.createElement("button", {
      key: i,
      type: "button",
      className: "twk-chip",
      role: "radio",
      "aria-checked": on,
      "data-on": on ? '1' : '0',
      "aria-label": colors.join(', '),
      title: colors.join(' · '),
      style: {
        background: hero
      },
      onClick: () => onChange(o)
    }, sup.length > 0 && /*#__PURE__*/React.createElement("span", null, sup.map((c, j) => /*#__PURE__*/React.createElement("i", {
      key: j,
      style: {
        background: c
      }
    }))), on && /*#__PURE__*/React.createElement(__TwkCheck, {
      light: __twkIsLight(hero)
    }));
  })));
}
function TweakButton({
  label,
  onClick,
  secondary = false
}) {
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: secondary ? 'twk-btn secondary' : 'twk-btn',
    onClick: onClick
  }, label);
}
Object.assign(window, {
  useTweaks,
  TweaksPanel,
  TweakSection,
  TweakRow,
  TweakSlider,
  TweakToggle,
  TweakRadio,
  TweakSelect,
  TweakText,
  TweakNumber,
  TweakColor,
  TweakButton
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/craftos/tweaks-panel.jsx", error: String((e && e.message) || e) }); }

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.Alert = __ds_scope.Alert;

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Card = __ds_scope.Card;

__ds_ns.CardHeader = __ds_scope.CardHeader;

__ds_ns.CardTitle = __ds_scope.CardTitle;

__ds_ns.CardDescription = __ds_scope.CardDescription;

__ds_ns.CardContent = __ds_scope.CardContent;

__ds_ns.CardFooter = __ds_scope.CardFooter;

__ds_ns.Progress = __ds_scope.Progress;

__ds_ns.Separator = __ds_scope.Separator;

__ds_ns.Skeleton = __ds_scope.Skeleton;

__ds_ns.Table = __ds_scope.Table;

__ds_ns.ConnectionStatus = __ds_scope.ConnectionStatus;

__ds_ns.Toast = __ds_scope.Toast;

__ds_ns.Checkbox = __ds_scope.Checkbox;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.Label = __ds_scope.Label;

__ds_ns.RadioGroup = __ds_scope.RadioGroup;

__ds_ns.Select = __ds_scope.Select;

__ds_ns.Switch = __ds_scope.Switch;

__ds_ns.Textarea = __ds_scope.Textarea;

__ds_ns.ToggleGroup = __ds_scope.ToggleGroup;

__ds_ns.ActionTile = __ds_scope.ActionTile;

__ds_ns.AppHeader = __ds_scope.AppHeader;

__ds_ns.FlavorTile = __ds_scope.FlavorTile;

__ds_ns.KPICard = __ds_scope.KPICard;

__ds_ns.PageHero = __ds_scope.PageHero;

__ds_ns.PinPad = __ds_scope.PinPad;

__ds_ns.StatusBadge = __ds_scope.StatusBadge;

__ds_ns.SummaryTile = __ds_scope.SummaryTile;

__ds_ns.Accordion = __ds_scope.Accordion;

__ds_ns.Collapsible = __ds_scope.Collapsible;

__ds_ns.Tabs = __ds_scope.Tabs;

__ds_ns.AlertDialog = __ds_scope.AlertDialog;

__ds_ns.Calendar = __ds_scope.Calendar;

__ds_ns.Dialog = __ds_scope.Dialog;

__ds_ns.DropdownMenu = __ds_scope.DropdownMenu;

__ds_ns.Popover = __ds_scope.Popover;

__ds_ns.Sheet = __ds_scope.Sheet;

__ds_ns.Tooltip = __ds_scope.Tooltip;

})();
