# Tori 1.1 upgrade verification

## Baseline reproduction

The 1.0.0 Electron desktop build at commit `8e1ae8f` ran with disposable profiles. The probe selected Custom text in Practice, used Guided correction, and entered text through the native editor. It ran once with the original default and once with Mistake sound enabled.

| Probe | Observed in 1.0.0 |
| --- | --- |
| English target `cat dog`, commit `cax` | The input retained `ca`. The separate error label displayed `cax → c` for the multi-character commit. Only the current-target highlight existed. Backspace left `ca` in the editor. |
| Pashto target `ښه ورځ`, commit `ش` | The input remained empty. The separate label displayed `ش → ښ`. No wrong-glyph or word marker existed. |
| Sound | No oscillator started under the default. After enabling Mistake sound, one oscillator started per erroneous event in each tested language. This baseline probe did not measure the audio waveform or monitor a physical speaker. |
| Bundled inventory | English 19 guided, 3 checkpoints, 15 passages. Pashto 24 guided, 3 checkpoints, 15 passages. Dari 20 guided, 3 checkpoints, 15 passages. |

The baseline observations reproduce editing and feedback behavior. The project owner's report describes their listening experience independently.

## Upgrade data policy

Treat each saved profile and score from 1.0 as historical data. Continue to parse backup format 1. Store optional key timings and mistake words for new results. Retain the old `v1` comparison key. Store new tests under `v2/<correction policy>/…`. Keep the legacy sound checkbox value. Existing users who had it checked hear the error cue after upgrade. They can opt into the key and completion cues. New profiles hear a quiet error cue at 30% volume and start with ordinary clicks disabled.

The versioned Windows test uses the retained 1.0.0 installer, creates English and Dari profiles with different sound choices in a temporary data directory, completes real 1.0 activities, saves one custom passage, and awards a passage milestone. It then installs 1.1.0 at the same disposable location and checks data against the exported 1.0 backup. The test restores and re-exports the backup in 1.1.0 and uninstalls the test copy.

During seeding, the 1.0 setup flow changed the first profile's saved practice language while creating the second profile. The upgrade preserves that stored preference. The verifier explicitly opens the English course to inspect the English lesson mastery, then restores the backup and checks the original preference again. Tori 1.1 keeps new-profile setup preferences separate from the active profile.
