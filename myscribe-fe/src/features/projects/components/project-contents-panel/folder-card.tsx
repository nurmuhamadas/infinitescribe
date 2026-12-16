import {
  DotsThreeIcon,
  FolderPlusIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import {
  MAX_FOLDER_DEPTH,
  type Folder,
  type FolderTreeNode,
} from '../../types/folder'
import {
  formatFolderCount,
  formatFolderDate,
  getFolderPath,
} from '../../utils/folder-tree'

interface FolderCardProps {
  projectId: string
  node: FolderTreeNode
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
}

export function FolderCard({
  projectId,
  node,
  onCreateInFolder,
  onRenameFolder,
}: FolderCardProps) {
  const { folder, depth, children } = node
  const canNest = depth < MAX_FOLDER_DEPTH

  return (
    <li className="relative">
      <Link
        to={getFolderPath(projectId, folder.id)}
        className="group flex h-full flex-col rounded-xl focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className="-mb-px ml-0.5 h-2 w-12 rounded-t-md border-x border-t border-border bg-muted/65 transition-colors duration-150 group-hover:border-primary/45 group-hover:bg-primary/[0.09]"
        />
        <article className="flex flex-1 flex-col rounded-xl rounded-tl-none border border-border bg-card p-4 text-card-foreground transition-colors duration-150 group-hover:border-primary/45">
          <div className="flex items-start justify-between gap-3 pr-9">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/50 text-muted-foreground transition-colors duration-150 group-hover:border-primary/20 group-hover:bg-primary/[0.08] group-hover:text-primary">
              <FolderSimpleIcon
                weight="duotone"
                className="size-4.5"
                aria-hidden="true"
              />
            </span>
          </div>

          <h3 className="mt-3.5 truncate font-heading text-[15px] font-semibold tracking-tight text-foreground transition-colors duration-150 group-hover:text-primary">
            {folder.name}
          </h3>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <FolderSimpleIcon className="size-3.5" aria-hidden="true" />
              {formatFolderCount(children.length)}
            </span>
            <time dateTime={folder.updated_at}>
              {formatFolderDate(folder.updated_at)}
            </time>
          </div>
        </article>
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${folder.name}`}
              className="absolute top-5 right-3 z-10 text-muted-foreground hover:text-foreground"
            />
          }
        >
          <DotsThreeIcon weight="bold" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => {
                onRenameFolder(folder)
              }}
            >
              <PencilSimpleIcon aria-hidden="true" />
              Rename
            </DropdownMenuItem>
            {canNest ? (
              <DropdownMenuItem
                onClick={() => {
                  onCreateInFolder(folder)
                }}
              >
                <FolderPlusIcon aria-hidden="true" />
                New folder
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
