import { MotionConfig } from 'motion/react'

import { FeatureRow, FigureFrame } from './feature-row'
import { OfflineFigure } from './offline-figure'
import { OrganizeFigure } from './organize-figure'
import { ReviewFigure } from './review-figure'

export function FeatureShowcase() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        id="features"
        aria-labelledby="features-heading"
        className="border-b border-border"
      >
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28 lg:pb-16">
          <div className="max-w-2xl">
            <h2
              id="features-heading"
              className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              Everything below works with the network unplugged.
            </h2>
            <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">
              MyScribe is free and open source under the MIT license. It runs in
              your browser and on your own machine, from the first upload to the
              last exported subtitle.
            </p>
          </div>

          <div className="mt-12 space-y-12 sm:mt-16 sm:space-y-16 lg:mt-10 lg:space-y-0">
            <FeatureRow
              id="offline"
              title="Transcription that never leaves your machine"
              figureSide="right"
              surfaceTone="base"
              figure={
                <FigureFrame label="The six local Transcription Models">
                  <OfflineFigure />
                </FigureFrame>
              }
              facts={[
                { label: 'Transcription Models', value: '6 local' },
                { label: 'Languages', value: 'English, Indonesian' },
                { label: 'Cost', value: 'Free' },
              ]}
              docHref="/docs/guides/transcription-models-and-languages/"
              docLabel="Compare Transcription Models"
            >
              <p>
                MyScribe transcribes with faster-whisper on your own hardware.
                Pick any of six Transcription Models, from tiny for a quick
                check to large-v3-turbo for near-best accuracy at speed.
              </p>
              <p>
                It uses your NVIDIA GPU through CUDA when one is available and
                switches to the CPU on its own when it is not, or when the GPU
                runs out of memory.
              </p>
            </FeatureRow>

            <FeatureRow
              id="organize"
              title="Recordings filed where you expect to find them"
              figureSide="left"
              surfaceTone="recessed"
              figure={
                <FigureFrame label="A Project with nested Folders and Files">
                  <OrganizeFigure />
                </FigureFrame>
              }
              facts={[
                { label: 'Folder depth', value: 'Up to 3 levels' },
                { label: 'File size', value: 'Up to 500 MB' },
                { label: 'Media formats', value: '6 audio, 4 video' },
              ]}
              docHref="/docs/guides/projects-and-folders/"
              docLabel="Learn about Projects and Folders"
            >
              <p>
                Organize audio and video Files into Projects, then nest Folders
                up to three levels deep, like a client, a season, and its raw
                takes.
              </p>
              <p>
                Search a Project by File name, and drag a File onto another
                Folder or use the move dialog when the structure changes.
              </p>
            </FeatureRow>

            <FeatureRow
              id="review"
              title="Listen, jump to the quote, fix the wording"
              figureSide="right"
              surfaceTone="base"
              figure={
                <FigureFrame label="Synchronized playback beside an editable Transcript">
                  <ReviewFigure />
                </FigureFrame>
              }
              facts={[
                { label: 'Playback speed', value: '0.5× to 2×' },
                { label: 'Seek', value: 'Click any Segment' },
                { label: 'Edits', value: 'Inline, per Segment' },
              ]}
              docHref="/docs/guides/reviewing-and-editing-transcripts/"
              docLabel="Review and edit a Transcript"
            >
              <p>
                The Transcript plays back in sync with the recording, and the
                Segment you are hearing stays highlighted. Click a Segment’s
                timestamp to jump straight to it.
              </p>
              <p>
                Slow down to 0.5× for a fast talker, then correct names and
                terms inline. Edited Segments are marked so you know what
                changed.
              </p>
            </FeatureRow>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
