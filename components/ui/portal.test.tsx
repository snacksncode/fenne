/// <reference types="jest" />
import { act, create } from 'react-test-renderer';
import { Portal, PortalHost } from './portal';

const Screen = ({ name, isOpen, children }: { name: string; isOpen?: boolean; children?: React.ReactNode }) => (
  <>
    <Portal>{isOpen && `menu of ${name}`}</Portal>
    {children}
    <PortalHost />
  </>
);

it('draws a menu once, on the screen that it was opened on', () => {
  let app!: ReturnType<typeof create>;
  const show = (openIn?: string, isSecond = true) => {
    const screens = <><Screen name="tabs" isOpen={openIn === 'tabs'} />{isSecond && <Screen name="settings" isOpen={openIn === 'settings'} />}</>;
    act(() => (app ? app.update(screens) : void (app = create(screens))));
    return app.toJSON();
  };
  expect(show()).toBeNull();
  expect(show('settings')).toBe('menu of settings');
  expect(show()).toBeNull();
  expect(show(undefined, false)).toBeNull();
  expect(show('tabs', false)).toBe('menu of tabs');
  // Another screen opens while the menu is still going away.
  expect(show('tabs')).toBe('menu of tabs');
});
