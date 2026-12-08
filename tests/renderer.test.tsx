// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import '../src/renderer/src/i18n'
import { LanguageSelect } from '../src/renderer/src/views'

afterEach(cleanup)

it('shows all three practice languages in a labeled native selector', () => {
  render(<LanguageSelect value="fa-AF" change={() => undefined} />)
  const selector = screen.getByLabelText('Practice language') as HTMLSelectElement
  expect(selector.value).toBe('fa-AF')
  expect([...selector.options].map(option => option.value)).toEqual(['en-US', 'ps-AF', 'fa-AF'])
})
