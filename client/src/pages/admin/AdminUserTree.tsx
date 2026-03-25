import { trpc } from "@/lib/trpc";
import { Users, GitBranch } from "lucide-react";
import { useI18n } from "@/i18n";

interface TreeNode {
  uid: string;
  referrerUid: string | null;
  level: number;
  walletAddress: string;
  country: string | null;
  createdAt: Date;
  children?: TreeNode[];
}

function buildTree(users: TreeNode[], rootUid?: string): TreeNode[] {
  const roots = users.filter(u => u.referrerUid === (rootUid || null));
  return roots.map(root => ({
    ...root,
    children: buildTree(users, root.uid),
  }));
}

function TreeNodeItem({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  return (
    <div>
      <div className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-[oklch(0.16_0.028_260)] transition-colors" style={{ paddingLeft: `${12 + depth * 20}px` }}>
        {depth > 0 && <div className="w-4 h-px bg-[oklch(0.35_0.08_25)] flex-shrink-0" />}
        <div className="w-6 h-6 rounded-full bg-[oklch(0.55_0.22_25/0.15)] border border-[oklch(0.55_0.22_25/0.3)] flex items-center justify-center flex-shrink-0">
          <Users className="w-3 h-3 text-[oklch(0.65_0.22_25)]" />
        </div>
        <span className="font-mono text-xs text-[oklch(0.65_0.22_25)]">{node.uid}</span>
        <span className="text-xs text-[oklch(0.5_0.02_260)]">Lv.{node.level}</span>
        {node.country && <span className="text-xs text-[oklch(0.45_0.02_260)]">{node.country}</span>}
        {node.children && node.children.length > 0 && (
          <span className="text-xs text-[oklch(0.4_0.02_260)] ml-auto">+{node.children.length}</span>
        )}
      </div>
      {node.children?.map(child => <TreeNodeItem key={child.uid} node={child} depth={depth + 1} />)}
    </div>
  );
}

export default function AdminUserTree() {
  const { t } = useI18n();
  const { data: users, isLoading } = trpc.botUsers.getTree.useQuery({});
  const tree = users ? buildTree(users as TreeNode[]) : [];
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <GitBranch className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
        <div>
          <h1 className="text-xl font-display font-bold text-white">{t.userTree.title}</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.userTree.subtitle}</p>
        </div>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-[oklch(0.55_0.22_25)] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tree.length === 0 ? (
          <div className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.userTree.noTree}</div>
        ) : (
          <div className="space-y-1">
            {tree.map(node => <TreeNodeItem key={node.uid} node={node} />)}
          </div>
        )}
      </div>
    </div>
  );
}
