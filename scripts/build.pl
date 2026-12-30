# 계산기 페이지 조립: perl scripts/build.pl   (buson2 폴더에서 실행)
#  _src/parts      머리말·바닥글      _src/sections   계산기 화면 12개
# 각 페이지의 <!--bo:이름--> 와 <!--/bo:이름--> 사이만 새로 채운다. 제목·설명 글은 페이지 파일에서 바로 고친다.
# 화면이나 공용 부분, assets의 js/css를 고치면 아래 $V를 올리고 다시 실행한다.
use utf8; use strict; use open qw(:std :utf8);
my $V='20261230c';
my %page=(''=>'home',dungeon=>'dungeon',spec=>'spec',upgrade=>'upgrade',driver=>'driver',sub=>'sub',compare=>'compare',party=>'party',arcana=>'arcana',pet=>'race',enhance=>'enh',soul=>'soul',giwon=>'giwon',wing=>'wing',character=>'charcmp');
my @sec=qw(home dungeon spec upgrade driver sub compare party arcana race enh charcmp);
my @js=((map{"app/$_"}qw(paths sections core share party arcana pet enhance character upgrade soul)),qw(giwon wing upgrade-extra daevanion hitcut),"app/nav");
sub rd{ local $/; open my $h,"<:raw:utf8",$_[0] or die "$_[0] 없음"; my $x=<$h>; close $h; $x=~s/\r\n/\n/g; $x }
sub wr{ my($f,$x)=@_; return 0 if -e $f && rd($f) eq $x; open my $h,">:raw:utf8",$f or die $f; print $h $x; close $h; 1 }
my %s=map{ $_=>rd("_src/sections/$_.html") } @sec; my %part=(header=>rd('_src/parts/header.html'),footer=>rd('_src/parts/footer.html'));
# 다른 화면은 스크립트로 숨겨서 넣는다
sub q_{ my $x=shift; $x=~s/\\/\\\\/g; $x=~s/`/\\`/g; $x=~s/\$\{/\\\${/g; $x=~s/<\/script/<\\\/script/g; "`$x`" }
my $sj="/* scripts/build.pl이 _src/sections로 만든 파일. 직접 고치지 않는다 */\nconst BO_HTML={\n".join(",\n",map{ "$_:".q_($s{$_}) } @sec)."\n};\nObject.keys(BO_HTML).forEach(k=>{\n  if(document.getElementById('page-'+k)) return;\n  document.getElementById('bo-article').insertAdjacentHTML('beforebegin',BO_HTML[k]);\n  document.getElementById('page-'+k).classList.add('hidden');\n});\n";
my $n=wr('assets/app/sections.js',$sj);
my $styles=join "\n",map{ "<link rel=\"stylesheet\" href=\"/assets/$_.css?v=$V\">" } 'app/app','app/article','m-table';
my $scripts=join "\n",map{ "<script defer src=\"/assets/$_.js?v=$V\"></script>" } @js;
for my $d (sort keys %page){
  my $k=$page{$d}; my $f=($d?"$d/":'').'index.html'; my $x=rd($f);
  $x=~/<body data-page="\Q$k\E">/ or die "$f: body data-page가 $k 가 아님";
  (my $head=$part{header})=~s/(<a class="tab)(" data-page="@{[ $k=~m{^(soul|giwon|wing)$}?'enh':$k ]}")/$1 active$2 aria-current="page"/;
  my $tool=$s{ $k=~/^(soul|giwon|wing)$/?'enh':$k };
  if($k=~/^(soul|giwon|wing)$/){ my $id={soul=>'so_main',giwon=>'gw_main',wing=>'wg_main'}->{$k};
    $tool=~s/<div id="en_main">/<div id="en_main" style="display:none">/ or die; $tool=~s/<div id="$id" style="display:none">/<div id="$id">/ or die;
    $tool=~s/subtab active(" id="en_mode_enh")/subtab$1/ or die; $tool=~s/subtab(" id="en_mode_$k")/subtab active$1/ or die }
  $tool="$s{home}$tool" if $k eq 'charcmp';
  my %r=(styles=>"$styles\n",header=>$head,tool=>$tool,footer=>"$part{footer}$scripts\n");
  for my $m (sort keys %r){ my $c=$x=~s/(<!--bo:$m-->).*?(<!--\/bo:$m-->)/$1\n$r{$m}$2/s; die "$f: bo:$m 자리 없음" unless $c }
  my $w=wr($f,$x); $n+=$w; printf "%-22s %-8s %6d자%s\n",$f,$k,length $x,$w?' 바뀜':'';
}
print "바뀐 파일 ${n}개, 버전 ${V}\n";
