# Debug: Modal entire popup scrolls

## Symptom
Add Product modal opens; wheel/scroll moves the whole dialog instead of content inside.

## Reproduce (measured)
- Open `/dashboard/products` → Add Product
- CDP: `dialogH=827`, `vh=337`, `shellOverflow=auto`, `dialogMaxH=none`, `bodyOverflow=visible`

## Root cause
Outer overlay used `overflow-y-auto` with no dialog `max-height`; body was `overflow:visible`. Tall forms scrolled the shell, so the whole popup moved.

## Fix
Shared `Modal`: pin overlay (`overflow-hidden`), dialog `max-h-[calc(100vh-2rem)] flex flex-col`, body `min-h-0 flex-1 overflow-y-auto`.

## Verify (after fix)
- shellOverflow=`hidden`, bodyOverflow=`auto`
- dialogH=`306` ≤ vh=`337`, dialogMaxH capped
- body.scrollTop=400 moved content; headerPinned=`true`
