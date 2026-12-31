import { expect, it } from 'vitest'
import { launchAt } from '@/lib/launch'

it('火箭先点火后离地，助推器、整流罩、级间依次分离', () => {
  expect(launchAt(2).height).toBe(0)
  expect(launchAt(2).stages['BoosterFlames Size']).toBe(1)
  expect(launchAt(17).stages['SRBs Separate']).toBe(10)
  expect(launchAt(21).stages['Fairing Open']).toBe(0)
  expect(launchAt(30).stages['Fairing Open']).toBe(45)
  expect(launchAt(45).stages['InterstageAdapter MoveZ']).toBe(-150)
  expect(launchAt(60).height).toBe(42000)
  expect(launchAt(0).stages['SRBs Size']).toBe(1)
  expect(launchAt(0).stages['UpperStageFlames Size']).toBe(0)
})
