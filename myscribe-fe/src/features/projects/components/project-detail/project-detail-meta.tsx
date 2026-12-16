import type { Project } from '../../types/project'

const timestampFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const formatTimestamp = (iso: string): string =>
  timestampFormatter.format(new Date(iso))

interface ProjectDetailMetaProps {
  project: Project
}

export function ProjectDetailMeta({ project }: ProjectDetailMetaProps) {
  return (
    <dl className="flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-border py-3.5 text-xs tabular-nums">
      <div className="flex items-center gap-2">
        <dt className="text-muted-foreground">Folders</dt>
        <dd className="font-medium text-foreground">
          {project.folder_count} folders
        </dd>
      </div>
      <div className="flex items-center gap-2">
        <dt className="text-muted-foreground">Files</dt>
        <dd className="font-medium text-foreground">
          {project.file_count} files
        </dd>
      </div>
      <div className="flex items-center gap-2">
        <dt className="text-muted-foreground">Created</dt>
        <dd className="font-medium text-foreground">
          <time dateTime={project.created_at}>
            {formatTimestamp(project.created_at)}
          </time>
        </dd>
      </div>
      <div className="flex items-center gap-2">
        <dt className="text-muted-foreground">Updated</dt>
        <dd className="font-medium text-foreground">
          <time dateTime={project.updated_at}>
            {formatTimestamp(project.updated_at)}
          </time>
        </dd>
      </div>
    </dl>
  )
}
