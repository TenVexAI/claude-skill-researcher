interface Props {
  oldContent: string
  newContent: string
  title?: string
}

export default function SkillDiff({ oldContent, newContent, title }: Props) {
  const oldLines = oldContent.split('\n')
  const newLines = newContent.split('\n')

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">{title || 'Skill Diff'}</h3>
      <div className="grid grid-cols-2 gap-2 font-mono text-xs">
        <div>
          <p className="text-red-400 text-xs mb-2 font-sans">Previous</p>
          <div className="bg-gray-950 rounded p-3 overflow-auto max-h-64">
            {oldLines.map((line, i) => <div key={i} className="text-gray-400 whitespace-pre">{line}</div>)}
          </div>
        </div>
        <div>
          <p className="text-green-400 text-xs mb-2 font-sans">Current</p>
          <div className="bg-gray-950 rounded p-3 overflow-auto max-h-64">
            {newLines.map((line, i) => <div key={i} className="text-gray-400 whitespace-pre">{line}</div>)}
          </div>
        </div>
      </div>
    </div>
  )
}
